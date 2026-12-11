import "server-only";
import type { ClientSession, Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { parseCivilDate } from "@/lib/dates";
import { parsePercentToBasisPoints, parseRupeesToPaise } from "@/lib/money";
import { containsPattern, type DebtListQuery } from "@/lib/query";
import { debtCreateSchema, debtUpdateSchema, takenSchema } from "@/lib/validations/schemas";
import { Debt } from "@/models/Debt";
import { Repayment } from "@/models/Repayment";
import { Transaction } from "@/models/Transaction";
import type { DebtDetail, DebtDto, PageResult } from "@/types";
import { asObjectId, recomputeDebt, userObjectId, withTransaction } from "@/services/ledger";
import { mapDebt, mapRepayment, pageResult } from "@/services/mappers";
import { balanceDeltaForCreate } from "@/lib/calculations/ledgerRules";

function optionalDate(value: string | null | undefined, field: string): Date | null {
  if (!value) return null;
  return parseCivilDate(value, field);
}

function optionalRate(value: string | null | undefined): number | null {
  if (!value) return null;
  return parsePercentToBasisPoints(value);
}

async function paidByDebt(userId: Types.ObjectId, debtIds: Types.ObjectId[]) {
  const rows = await Repayment.aggregate<{ _id: Types.ObjectId; paid: number }>([
    { $match: { userId, debtId: { $in: debtIds } } },
    { $group: { _id: "$debtId", paid: { $sum: "$amount" } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.paid]));
}

export async function listDebts(userId: string, query: DebtListQuery): Promise<PageResult<DebtDto>> {
  await connectDB();
  const uid = userObjectId(userId);
  const filter: Record<string, unknown> = { userId: uid };
  if (query.category) filter.category = query.category;
  if (query.exclude.length > 0) {
    filter.category = query.category
      ? query.category
      : { $nin: query.exclude };
  }
  if (query.status) filter.status = query.status;
  if (query.outstandingOnly) filter.outstandingAmount = { $gt: 0 };
  const pattern = containsPattern(query.q);
  if (pattern) filter.description = pattern;

  const [total, debts] = await Promise.all([
    Debt.countDocuments(filter),
    Debt.find(filter).sort({ createdDate: -1, _id: -1 }).skip(query.skip).limit(query.limit).lean(),
  ]);
  const paid = await paidByDebt(
    uid,
    debts.map((debt) => debt._id),
  );

  return pageResult(
    debts.map((debt) => mapDebt(debt, paid.get(String(debt._id)) ?? 0)),
    query.page,
    query.limit,
    total,
  );
}

export async function getDebt(userId: string, debtId: string): Promise<DebtDetail> {
  await connectDB();
  const uid = userObjectId(userId);
  const id = asObjectId(debtId, "Debt");
  const debt = await Debt.findOne({ _id: id, userId: uid }).lean();
  if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");

  const [paid, repayments] = await Promise.all([
    paidByDebt(uid, [id]),
    Repayment.find({ userId: uid, debtId: id }).sort({ paymentDate: -1, _id: -1 }).lean(),
  ]);

  return {
    ...mapDebt(debt, paid.get(String(id)) ?? 0),
    repayments: repayments.map(mapRepayment),
  };
}

async function insertLiability(
  session: ClientSession,
  userId: Types.ObjectId,
  input: {
    type: "DEBT" | "TAKEN";
    amount: number;
    category: DebtDto["category"];
    description: string;
    date: Date;
    source: string;
    dueDate: Date | null;
    interestRate: number | null;
  },
) {
  const [debt] = await Debt.create(
    [
      {
        userId,
        description: input.description,
        category: input.category,
        originalAmount: input.amount,
        outstandingAmount: 0,
        source: input.source,
        createdDate: input.date,
        dueDate: input.dueDate,
        interestRate: input.interestRate,
        status: "ACTIVE",
      },
    ],
    { session },
  );

  const [transaction] = await Transaction.create(
    [
      {
        userId,
        type: input.type,
        amount: input.amount,
        balanceDelta: balanceDeltaForCreate(input.type, input.amount, true),
        category: input.category,
        description: input.description,
        date: input.date,
        source: input.source,
        paymentMethod: "",
        debtId: debt._id,
        referenceId: debt._id,
      },
    ],
    { session },
  );

  debt.openingTransactionId = transaction._id;
  await debt.save({ session });
  await recomputeDebt(debt._id, userId, session);
  return debt;
}

export async function createDebt(userId: string, body: unknown) {
  const input = debtCreateSchema.parse(body);
  const uid = userObjectId(userId);
  const debt = await withTransaction((session) =>
    insertLiability(session, uid, {
      type: "DEBT",
      amount: parseRupeesToPaise(input.amount),
      category: input.category,
      description: input.description,
      date: parseCivilDate(input.date),
      source: "",
      dueDate: null,
      interestRate: null,
    }),
  );
  return mapDebt(debt, 0);
}

export async function createTaken(userId: string, body: unknown) {
  const input = takenSchema.parse(body);
  const uid = userObjectId(userId);
  const debt = await withTransaction((session) =>
    insertLiability(session, uid, {
      type: "TAKEN",
      amount: parseRupeesToPaise(input.amount),
      category: input.category,
      description: input.description,
      date: parseCivilDate(input.date),
      source: input.source,
      dueDate: optionalDate(input.dueDate, "dueDate"),
      interestRate: optionalRate(input.interestRate),
    }),
  );
  return mapDebt(debt, 0);
}

export async function updateDebt(userId: string, debtId: string, body: unknown) {
  const input = debtUpdateSchema.parse(body);
  const uid = userObjectId(userId);
  const id = asObjectId(debtId, "Debt");
  const amount = parseRupeesToPaise(input.amount);
  const date = parseCivilDate(input.date);

  const debt = await withTransaction(async (session) => {
    const current = await Debt.findOne({ _id: id, userId: uid }).session(session);
    if (!current) throw new AppError("Debt not found", 404, "NOT_FOUND");
    if (!current.openingTransactionId) {
      throw new AppError("This debt has no opening transaction", 409, "MISSING_OPENING");
    }

    const opening = await Transaction.findOne({
      _id: current.openingTransactionId,
      userId: uid,
      debtId: id,
    }).session(session);
    if (!opening) throw new AppError("Opening transaction not found", 404, "NOT_FOUND");

    opening.amount = amount;
    opening.balanceDelta = amount;
    opening.date = date;
    if (opening.type !== "EXPENSE") {
      opening.category = input.category;
      opening.description = input.description;
      opening.source = input.source;
    }
    await opening.save({ session });

    current.description = input.description;
    current.category = input.category;
    current.source = input.source;
    current.createdDate = date;
    current.dueDate = optionalDate(input.dueDate, "dueDate");
    current.interestRate = optionalRate(input.interestRate);
    current.originalAmount = amount;
    await current.save({ session });

    return recomputeDebt(id, uid, session, "That amount would make outstanding debt negative");
  });

  await connectDB();
  const paid = await paidByDebt(uid, [id]);
  return mapDebt(debt, paid.get(String(id)) ?? 0);
}

export async function deleteDebt(userId: string, debtId: string) {
  const uid = userObjectId(userId);
  const id = asObjectId(debtId, "Debt");

  await withTransaction(async (session) => {
    const debt = await Debt.findOne({ _id: id, userId: uid }).session(session);
    if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");

    const others = await Transaction.countDocuments({
      userId: uid,
      debtId: id,
      _id: { $ne: debt.openingTransactionId },
    }).session(session);
    if (others > 0) {
      throw new AppError(
        "This debt has repayments or later charges and cannot be deleted.",
        409,
        "DEBT_IN_USE",
      );
    }

    if (debt.openingTransactionId) {
      await Transaction.deleteOne({ _id: debt.openingTransactionId, userId: uid }).session(session);
    }
    await Debt.deleteOne({ _id: id, userId: uid }).session(session);
  });
}
