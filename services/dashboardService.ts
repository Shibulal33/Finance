import "server-only";
import { excludesLoanAndGold, type DebtCategory } from "@/lib/constants";
import { monthlyDebtSeries } from "@/lib/calculations/history";
import { currentMonthKey, formatMonthLabel, isMonthKey, monthBounds, shiftMonthKey, trailingMonthKeys } from "@/lib/dates";
import { connectDB } from "@/lib/mongodb";
import { Debt } from "@/models/Debt";
import { Transaction } from "@/models/Transaction";
import type { DashboardData } from "@/types";
import { userObjectId } from "@/services/ledger";

async function sumAmount(
  userId: ReturnType<typeof userObjectId>,
  type: "EXPENSE" | "TAKEN" | "DEBT_PAID",
  start: Date,
  end: Date,
) {
  const rows = await Transaction.aggregate<{ total: number }>([
    { $match: { userId, type, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  return rows[0]?.total ?? 0;
}

export async function getDashboard(userId: string, requestedMonth?: string): Promise<DashboardData> {
  await connectDB();
  const uid = userObjectId(userId);
  const month = requestedMonth && isMonthKey(requestedMonth) ? requestedMonth : currentMonthKey();
  const bounds = monthBounds(month);

  const [debts, monthlyExpense, moneyTaken, debtPaid, events] = await Promise.all([
    Debt.find({ userId: uid }).select("category outstandingAmount").lean(),
    sumAmount(uid, "EXPENSE", bounds.start, bounds.end),
    sumAmount(uid, "TAKEN", bounds.start, bounds.end),
    sumAmount(uid, "DEBT_PAID", bounds.start, bounds.end),
    Transaction.find({ userId: uid, debtId: { $ne: null }, balanceDelta: { $ne: 0 } })
      .select("debtId date balanceDelta")
      .lean(),
  ]);

  const categories = new Map(debts.map((debt) => [String(debt._id), debt.category as DebtCategory]));
  const historyEvents = events.flatMap((event) => {
    if (!event.debtId) return [];
    const category = categories.get(String(event.debtId));
    if (!category) return [];
    return [
      {
        debtId: String(event.debtId),
        category,
        date: event.date,
        deltaPaise: event.balanceDelta,
      },
    ];
  });

  const totalDebt = debts.reduce((sum, debt) => sum + debt.outstandingAmount, 0);
  const debtExcludingLoanAndGold = debts.reduce(
    (sum, debt) => sum + (excludesLoanAndGold(debt.category) ? debt.outstandingAmount : 0),
    0,
  );

  return {
    month,
    monthLabel: formatMonthLabel(month),
    previousMonth: shiftMonthKey(month, -1),
    nextMonth: shiftMonthKey(month, 1),
    totalDebt,
    debtExcludingLoanAndGold,
    monthlyExpense,
    moneyTaken,
    debtPaid,
    hasBalanceHistory: historyEvents.length > 0,
    history: monthlyDebtSeries(historyEvents, trailingMonthKeys(month, 12)),
  };
}
