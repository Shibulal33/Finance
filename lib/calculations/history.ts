import { excludesLoanAndGold, type DebtCategory } from "@/lib/constants";
import { parseMonthKey, startOfNextMonthIst } from "@/lib/dates";

export type BalanceEvent = {
  debtId: string;
  category: DebtCategory;
  date: Date;
  deltaPaise: number;
};

export type DebtHistoryPoint = {
  month: string;
  totalDebt: number;
  debtExcludingLoanAndGold: number;
};

export function outstandingAt(
  events: BalanceEvent[],
  cutoffExclusive: Date,
  include: (event: BalanceEvent) => boolean = () => true,
): number {
  let total = 0;
  for (const event of events) {
    if (event.date < cutoffExclusive && include(event)) {
      total += event.deltaPaise;
    }
  }
  return total;
}

export function monthlyDebtSeries(events: BalanceEvent[], months: string[]): DebtHistoryPoint[] {
  return months.map((month) => {
    const { year, month: monthNumber } = parseMonthKey(month);
    const cutoff = startOfNextMonthIst(year, monthNumber);
    return {
      month,
      totalDebt: outstandingAt(events, cutoff),
      debtExcludingLoanAndGold: outstandingAt(events, cutoff, (event) =>
        excludesLoanAndGold(event.category),
      ),
    };
  });
}
