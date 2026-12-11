import "server-only";
import type { ClientSession, Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/constants";
import { currentMonthKey, isMonthKey, monthBounds, parseCivilDate, trailingMonthKeys } from "@/lib/dates";
import { parseRupeesToPaise } from "@/lib/money";
import { containsPattern, type ExpenseListQuery } from "@/lib/query";
import { expenseSchema } from "@/lib/validations/schemas";
import { Debt } from "@/models/Debt";
import { Transaction } from "@/models/Transaction";
import type { ExpenseReport, PageResult, TransactionDto } from "@/types";
import { balanceDeltaForCreate } from "@/lib/calculations/ledgerRules";
import { asObjectId, recomputeDebt, userObjectId, withTransaction } from "@/services/ledger";
import { mapTransaction, pageResult } from "@/services/mappers";

function dateFilter(query: Pick<ExpenseListQuery, "month" | "from" | "to">) {
  const range: { $gte?: Date; $lt?: Date } = {};
  if (query.month && isMonthKey(query.month)) {
    const bounds = monthBounds(query.month);
    range.$gte = bounds.start;
    range.$lt = bounds.end;
  }
  if (query.from && /^\d{4}-\d{2}-\d{2}$/.test(query.from)) {
    const start = parseCivilDate(query.from, "from");
    range.$gte = range.$gte && range.$gte > start ? range.$gte : start;
  }
  if (query.to && /^\d{4}-\d{2}-\d{2}$/.test(query.to)) {
    const end = new Date(parseCivilDate(query.to, "to").getTime() + 24 * 60 * 60 * 1000);
    range.$lt = range.$lt && range.$lt < end ? range.$lt : end;
  }
  return Object.keys(range).length > 0 ? range : undefined;
}

export async function listExpenses(
  userId: string,
  query: ExpenseListQuery,
): Promise<PageResult<TransactionDto>> {
  await connectDB();
  const uid = userObjectId(userId);
  const filter: Record<string, unknown> = { userId: uid, type: "EXPENSE" };
  if (query.category) filter.category = query.category;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
  const dates = dateFilter(query);
  if (dates) filter.date = dates;
  const pattern = containsPattern(query.q);
  if (pattern) filter.description = pattern;

  const [total, items] = await Promise.all([
    Transaction.countDocuments(filter),
    Transaction.find(filter).sort({ date: -1, _id: -1 }).skip(query.skip).limit(query.limit).lean(),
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

export async function getExpenseReport(userId: string, query: ExpenseListQuery): Promise<ExpenseReport> {
  await connectDB();
  const uid = userObjectId(userId);
  const match: Record<string, unknown> = { userId: uid, type: "EXPENSE" };
  if (query.category) match.category = query.category;
  if (query.paymentMethod) match.paymentMethod = query.paymentMethod;
  const dates = dateFilter(query);
  if (dates) match.date = dates;
  const pattern = containsPattern(query.q);
  if (pattern) match.description = pattern;

  const grouped = await Transaction.aggregate<{ _id: ExpenseCategory; total: number }>([
    { $match: match },
    { $group: { _id: "$category", total: { $sum: "$amount" } } },
  ]);

  const byCategory = EXPENSE_CATEGORIES.map((category) => ({
    category,
    total: grouped.find((row) => row._id === category)?.total ?? 0,
  })).filter((row) => row.total > 0);

  const anchor = query.month && isMonthKey(query.month) ? query.month : currentMonthKey();
  const months = trailingMonthKeys(anchor, 12);
  const chartMatch: Record<string, unknown> = { userId: uid, type: "EXPENSE" };
  if (query.category) chartMatch.category = query.category;
  if (query.paymentMethod) chartMatch.paymentMethod = query.paymentMethod;
  const window = monthBounds(months[0]);
  const windowEnd = monthBounds(months[months.length - 1]);
  chartMatch.date = { $gte: window.start, $lt: windowEnd.end };

  const monthlyRows = await Transaction.aggregate<{ _id: string; total: number }>([
    { $match: chartMatch },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m", date: "$date", timezone: "Asia/Kolkata" },
        },
        total: { $sum: "$amount" },
      },
    },
  ]);
  const monthlyMap = new Map(monthlyRows.map((row) => [row._id, row.total]));

  return {
    total: byCategory.reduce((sum, row) => sum + row.total, 0),
    byCategory,
    monthly: months.map((month) => ({ month, total: monthlyMap.get(month) ?? 0 })),
  };
}

async function resolveCardDebt(
  session: ClientSession,
  userId: Types.ObjectId,
  input: { debtId: string; createCardDebt: boolean; cardName: string; amount: number; date: Date },
  openingTransactionId?: Types.ObjectId,
): Promise<Types.ObjectId> {
  if (input.debtId) {
    const debt = await Debt.findOne({ _id: asObjectId(input.debtId, "Debt"), userId }).session(session);
    if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");
    return debt._id;
  }

  if (!input.createCardDebt) {
    throw new AppError("Choose a credit card debt or create one", 400, "CARD_REQUIRED", {
      debtId: "Choose a credit card debt or create one",
    });
  }

  const [debt] = await Debt.create(
    [
      {
        userId,
        description: input.cardName || "Credit Card",
        category: "OTHER",
        originalAmount: input.amount,
        outstandingAmount: 0,
        source: "Credit card",
        createdDate: input.date,
        dueDate: null,
        interestRate: null,
        status: "ACTIVE",
        openingTransactionId: openingTransactionId ?? null,
      },
    ],
    { session },
  );
  return debt._id;
}

export async function createExpense(userId: string, body: unknown) {
  const input = expenseSchema.parse(body);
  const uid = userObjectId(userId);
  const amount = parseRupeesToPaise(input.amount);
  const date = parseCivilDate(input.date);
  const linked = input.paymentMethod === "CREDIT_CARD";

  const transaction = await withTransaction(async (session) => {
    const debtId = linked
      ? await resolveCardDebt(session, uid, {
          debtId: input.debtId,
          createCardDebt: input.createCardDebt,
          cardName: input.cardName,
          amount,
          date,
        })
      : null;

    const [created] = await Transaction.create(
      [
        {
          userId: uid,
          type: "EXPENSE",
          amount,
          balanceDelta: balanceDeltaForCreate("EXPENSE", amount, Boolean(debtId)),
          category: input.category,
          description: input.description,
          date,
          source: "",
          paymentMethod: input.paymentMethod,
          debtId,
          referenceId: debtId,
        },
      ],
      { session },
    );

    if (debtId) {
      const debt = await Debt.findOne({ _id: debtId, userId: uid }).session(session);
      if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");
      if (!debt.openingTransactionId) {
        debt.openingTransactionId = created._id;
        debt.originalAmount = amount;
        debt.createdDate = date;
        if (input.cardName) debt.description = input.cardName;
        await debt.save({ session });
      }
      await recomputeDebt(debtId, uid, session);
    }

    return created;
  });

  return mapTransaction(transaction);
}

export async function updateExpense(userId: string, transactionId: string, body: unknown) {
  const input = expenseSchema.parse(body);
  const uid = userObjectId(userId);
  const id = asObjectId(transactionId, "Expense");
  const amount = parseRupeesToPaise(input.amount);
  const date = parseCivilDate(input.date);

  const transaction = await withTransaction(async (session) => {
    const current = await Transaction.findOne({ _id: id, userId: uid, type: "EXPENSE" }).session(session);
    if (!current) throw new AppError("Expense not found", 404, "NOT_FOUND");

    const oldDebtId = current.debtId ?? null;
    const wantsCard = input.paymentMethod === "CREDIT_CARD";
    let nextDebtId: Types.ObjectId | null = null;
    const openingDebt = oldDebtId
      ? await Debt.findOne({ _id: oldDebtId, userId: uid, openingTransactionId: current._id }).session(session)
      : null;

    if (wantsCard) {
      const keepingOpening = Boolean(openingDebt) && !input.debtId && input.createCardDebt;
      if (keepingOpening && openingDebt) {
        nextDebtId = openingDebt._id;
        if (input.cardName) openingDebt.description = input.cardName;
      } else if (!input.debtId && !input.createCardDebt && openingDebt) {
        nextDebtId = openingDebt._id;
      } else {
        nextDebtId = await resolveCardDebt(session, uid, {
          debtId: input.debtId,
          createCardDebt: input.createCardDebt,
          cardName: input.cardName,
          amount,
          date,
        }, current._id);
      }
    }

    if (oldDebtId && (!nextDebtId || !oldDebtId.equals(nextDebtId)) && openingDebt) {
      throw new AppError(
        "This purchase opened a credit card debt. Delete that debt, or keep the purchase on it.",
        409,
        "DEBT_IN_USE",
      );
    }

    current.amount = amount;
    current.balanceDelta = balanceDeltaForCreate("EXPENSE", amount, Boolean(nextDebtId));
    current.category = input.category;
    current.description = input.description;
    current.date = date;
    current.paymentMethod = input.paymentMethod;
    current.debtId = nextDebtId;
    current.referenceId = nextDebtId;
    await current.save({ session });

    if (nextDebtId) {
      const nextDebt = await Debt.findOne({ _id: nextDebtId, userId: uid }).session(session);
      if (nextDebt?.openingTransactionId && String(nextDebt.openingTransactionId) === String(current._id)) {
        nextDebt.originalAmount = amount;
        nextDebt.createdDate = date;
        if (input.cardName) nextDebt.description = input.cardName;
        await nextDebt.save({ session });
      }
    }

    if (oldDebtId && (!nextDebtId || !oldDebtId.equals(nextDebtId))) {
      await recomputeDebt(oldDebtId, uid, session, "Removing this expense would make outstanding debt negative");
    }
    if (nextDebtId) {
      await recomputeDebt(nextDebtId, uid, session, "That amount would make outstanding debt negative");
    }

    return current;
  });

  return mapTransaction(transaction);
}

export async function deleteExpense(userId: string, transactionId: string) {
  const uid = userObjectId(userId);
  const id = asObjectId(transactionId, "Expense");

  await withTransaction(async (session) => {
    const current = await Transaction.findOne({ _id: id, userId: uid, type: "EXPENSE" }).session(session);
    if (!current) throw new AppError("Expense not found", 404, "NOT_FOUND");

    if (current.debtId) {
      const debt = await Debt.findOne({ _id: current.debtId, userId: uid }).session(session);
      if (debt?.openingTransactionId && String(debt.openingTransactionId) === String(current._id)) {
        const others = await Transaction.countDocuments({
          userId: uid,
          debtId: debt._id,
          _id: { $ne: current._id },
        }).session(session);
        if (others > 0) {
          throw new AppError(
            "This purchase opened a credit card debt that has later activity.",
            409,
            "DEBT_IN_USE",
          );
        }
        await Transaction.deleteOne({ _id: current._id }).session(session);
        await Debt.deleteOne({ _id: debt._id, userId: uid }).session(session);
        return;
      }
    }

    const debtId = current.debtId;
    await Transaction.deleteOne({ _id: current._id }).session(session);
    if (debtId) {
      await recomputeDebt(debtId, uid, session, "Deleting this expense would make outstanding debt negative");
    }
  });
}
