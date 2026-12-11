"use client";

import { useState } from "react";
import { TransactionWizard } from "@/components/forms/TransactionWizard";
import styles from "./shell.module.css";

export function Fab({ initialStep = "pick", presetDebtId }: { initialStep?: "pick" | "DEBT_PAID"; presetDebtId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.fab} aria-label="Add transaction" onClick={() => setOpen(true)}>
        +
      </button>
      <TransactionWizard open={open} onClose={() => setOpen(false)} initialStep={initialStep} presetDebtId={presetDebtId} />
    </>
  );
}
