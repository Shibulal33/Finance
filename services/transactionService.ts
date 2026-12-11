import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { isMonthKey, monthBounds, parseCivilDate } from "@/lib/dates";
import { parseRupeesToPaise } from "@/lib/money";
import { containsPattern, type TransactionListQuery } from "@/lib/query";
import { debtPaidSchema } from "@/lib/validations/schemas";
import { Debt } from "@/models/Debt";
import { Repayment } from "@/models/Repayment";
import { Transaction } from "@/models/Transaction";
import type { PageResult, TransactionDto } from "@/types";
import { balanceDeltaForCreate } from "@/lib/calculations/ledgerRules";
import { asObjectId, recomputeDebt, userObjectId, withTransaction } from "@/services/ledger";
import { mapTransaction, pageResult } from "@/services/mappers";
import { deleteDebt, updateDebt } from "@/services/debtService";
import { deleteExpense, updateExpense } from "@/services/expenseService";

export async function listTransactions(
  userId: string,
  query: TransactionListQuery,
): Promise<PageResult<TransactionDto>> {
  await connectDB();
  const uid = userObjectId(userId);
  const filter: Record<string, unknown> = { userId: uid };
  if (query.type) filter.type = query.type;

  const range: { $gte?: Date; $lt?: Date } = {};
  if (query.month && isMonthKey(query.month)) {
    const bounds = monthBounds(query.month);
    range.$gte = bounds.start;
    range.$lt = bounds.end;
  }
  if (query.from) {
    const start = parseCivilDate(query.from, "from");
    range.$gte = range.$gte && range.$gte > start ? range.$gte : start;
  }
  if (query.to) {
    const end = new Date(parseCivilDate(query.to, "to").getTime() + 24 * 60 * 60 * 1000);
    range.$lt = range.$lt && range.$lt < end ? range.$lt : end;
  }
  if (range.$gte || range.$lt) filter.date = range;

  const pattern = containsPattern(query.q);
  if (pattern) filter.description = pattern;

  const sort = query.sort === "oldest" ? ({ date: 1, _id: 1 } as const) : ({ date: -1, _id: -1 } as const);
  const [total, items] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter).sort(sort).skip(query.skip).limit(query.limit).lean(),
  ]);

  const debtIds = items.flatMap((item) => (item.debtId ? [item.debtId] : []));
  const debts = await Debt.find({ _id: { $in: debtIds }, userId: uid }).select("description category").lean();
  const debtMap = new Map(debts.map((debt) => [String(debt._id), debt]));

  return pageResult(
    items.map((item) => mapTransaction(item, item.debtId ? debtMap.get(String(item.debtId)) : null)),
    query.page,
    query.limit,
    total,
  );
}

export async function getTransaction(userId: string, transactionId: string): Promise<TransactionDto> {
  await connectDB();
  const uid = userObjectId(userId);
  const transaction = await Transaction.findOne({
    _id: asObjectId(transactionId, "Transaction"),
    userId: uid,
  }).lean();
  if (!transaction) throw new AppError("Transaction not found", 404, "NOT_FOUND");

  const debt = transaction.debtId
    ? await Debt.findOne({ _id: transaction.debtId, userId: uid }).select("description category").lean()
    : null;
  return mapTransaction(transaction, debt);
}

export async function createDebtPaid(userId: string, body: unknown) {
  const input = debtPaidSchema.parse(body);
  const uid = userObjectId(userId);
  const amount = parseRupeesToPaise(input.amount);
  const date = parseCivilDate(input.date);
  const debtId = input.debtId ? asObjectId(input.debtId, "Debt") : null;

  const transaction = await withTransaction(async (session) => {
    if (debtId) {
      const debt = await Debt.findOne({ _id: debtId, userId: uid }).session(session);
      if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");
    }

    const [created] = await Transaction.create(
      [
        {
          userId: uid,
          type: "DEBT_PAID",
          amount,
          balanceDelta: balanceDeltaForCreate("DEBT_PAID", amount, Boolean(debtId)),
          category: input.category,
          description: input.description,
          date,
          source: input.source,
          paymentMethod: input.paymentMethod,
          debtId,
          referenceId: null,
        },
      ],
      { session },
    );

    if (debtId) {
      const [repayment] = await Repayment.create(
        [
          {
            userId: uid,
            debtId,
            transactionId: created._id,
            amount,
            paymentDate: date,
            paymentMethod: input.paymentMethod,
            description: input.description,
          },
        ],
        { session },
      );
      created.referenceId = repayment._id;
      await created.save({ session });
      await recomputeDebt(debtId, uid, session, "Payment exceeds outstanding debt");
    }

    return created;
  });

  return mapTransaction(transaction);
}

async function applyDebtPaidChange(
  userId: Types.ObjectId,
  transactionId: Types.ObjectId,
  body: unknown,
) {
  const input = debtPaidSchema.parse(body);
  const amount = parseRupeesToPaise(input.amount);
  const date = parseCivilDate(input.date);
  const nextDebtId = input.debtId ? asObjectId(input.debtId, "Debt") : null;

  return withTransaction(async (session) => {
    const current = await Transaction.findOne({
      _id: transactionId,
      userId,
      type: "DEBT_PAID",
    }).session(session);
    if (!current) throw new AppError("Payment not found", 404, "NOT_FOUND");

    if (nextDebtId) {
      const debt = await Debt.findOne({ _id: nextDebtId, userId }).session(session);
      if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");
    }

    const previousDebtId = current.debtId ?? null;
    current.amount = amount;
    current.balanceDelta = balanceDeltaForCreate("DEBT_PAID", amount, Boolean(nextDebtId));
    current.category = input.category;
    current.description = input.description;
    current.date = date;
    current.source = input.source;
    current.paymentMethod = input.paymentMethod;
    current.debtId = nextDebtId;

    if (nextDebtId) {
      const repayment = await Repayment.findOne({ transactionId: current._id, userId }).session(session);
      if (repayment) {
        repayment.debtId = nextDebtId;
        repayment.amount = amount;
        repayment.paymentDate = date;
        repayment.paymentMethod = input.paymentMethod;
        repayment.description = input.description;
        await repayment.save({ session });
        current.referenceId = repayment._id;
      } else {
        const [created] = await Repayment.create(
          [
            {
              userId,
              debtId: nextDebtId,
              transactionId: current._id,
              amount,
              paymentDate: date,
              paymentMethod: input.paymentMethod,
              description: input.description,
            },
          ],
          { session },
        );
        current.referenceId = created._id;
      }
    } else {
      await Repayment.deleteOne({ transactionId: current._id, userId }).session(session);
      current.referenceId = null;
    }

    await current.save({ session });

    if (previousDebtId && (!nextDebtId || !previousDebtId.equals(nextDebtId))) {
      await recomputeDebt(previousDebtId, userId, session);
    }
    if (nextDebtId) {
      await recomputeDebt(nextDebtId, userId, session, "Payment exceeds outstanding debt");
    }
    return current;
  });
}

export async function updateTransaction(userId: string, transactionId: string, body: unknown) {
  await connectDB();
  const uid = userObjectId(userId);
  const id = asObjectId(transactionId, "Transaction");
  const existing = await Transaction.findOne({ _id: id, userId: uid }).select("type debtId").lean();
  if (!existing) throw new AppError("Transaction not found", 404, "NOT_FOUND");

  if (existing.type === "EXPENSE") return updateExpense(userId, transactionId, body);
  if (existing.type === "DEBT_PAID") return mapTransaction(await applyDebtPaidChange(uid, id, body));
  if (!existing.debtId) throw new AppError("This transaction is not linked to a debt", 409, "UNLINKED");
  await updateDebt(userId, String(existing.debtId), body);
  return getTransaction(userId, transactionId);
}

export async function deleteTransaction(userId: string, transactionId: string) {
  await connectDB();
  const uid = userObjectId(userId);
  const id = asObjectId(transactionId, "Transaction");
  const existing = await Transaction.findOne({ _id: id, userId: uid }).select("type debtId").lean();
  if (!existing) throw new AppError("Transaction not found", 404, "NOT_FOUND");

  if (existing.type === "EXPENSE") {
    await deleteExpense(userId, transactionId);
    return;
  }

  if (existing.type === "DEBT" || existing.type === "TAKEN") {
    if (!existing.debtId) throw new AppError("This transaction is not linked to a debt", 409, "UNLINKED");
    await deleteDebt(userId, String(existing.debtId));
    return;
  }

  await withTransaction(async (session) => {
    const current = await Transaction.findOne({ _id: id, userId: uid, type: "DEBT_PAID" }).session(session);
    if (!current) throw new AppError("Payment not found", 404, "NOT_FOUND");
    const debtId = current.debtId;
    await Repayment.deleteOne({ transactionId: current._id, userId: uid }).session(session);
    await Transaction.deleteOne({ _id: current._id }).session(session);
    if (debtId) await recomputeDebt(debtId, uid, session);
  });
}
