"use client";

import { useState } from "react";
import { TransactionWizard } from "@/components/forms/TransactionWizard";

export function RepayButton({ debtId }: { debtId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button" onClick={() => setOpen(true)}>Add repayment</button>
      <TransactionWizard open={open} onClose={() => setOpen(false)} initialStep="DEBT_PAID" presetDebtId={debtId} />
    </>
  );
}
