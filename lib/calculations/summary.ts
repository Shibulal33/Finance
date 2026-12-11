import type { TransactionType } from "@/lib/constants";

export type DatedAmount = {
  type: TransactionType;
  amount: number;
  date: Date;
};

export function sumByType(
  transactions: DatedAmount[],
  type: TransactionType,
  startInclusive: Date,
  endExclusive: Date,
): number {
  let total = 0;
  for (const transaction of transactions) {
    if (
      transaction.type === type &&
      transaction.date >= startInclusive &&
      transaction.date < endExclusive
    ) {
      total += transaction.amount;
    }
  }
  return total;
}
