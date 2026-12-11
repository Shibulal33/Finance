import type { DebtStatus } from "@/lib/constants";

export function deriveStatus(outstandingPaise: number, repaymentCount: number): DebtStatus {
  if (outstandingPaise === 0) return "PAID";
  if (repaymentCount > 0) return "PARTIALLY_PAID";
  return "ACTIVE";
}

export function assertCanPay(paymentPaise: number, outstandingPaise: number): void {
  if (!Number.isInteger(paymentPaise) || paymentPaise <= 0) {
    throw new Error("Payment must be a positive amount");
  }
  if (paymentPaise > outstandingPaise) {
    throw new Error("Payment exceeds outstanding debt");
  }
}
