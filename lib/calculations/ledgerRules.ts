import type { TransactionType } from "@/lib/constants";

export function balanceDeltaForCreate(
  type: TransactionType,
  amountPaise: number,
  linkedToDebt: boolean,
): number {
  switch (type) {
    case "DEBT":
    case "TAKEN":
      return amountPaise;
    case "EXPENSE":
      return linkedToDebt ? amountPaise : 0;
    case "DEBT_PAID":
      return linkedToDebt ? -amountPaise : 0;
    default:
      return 0;
  }
}
