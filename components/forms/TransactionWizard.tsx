"use client";

import { useState } from "react";
import { Modal } from "@/components/common/Modal";
import styles from "@/components/common/overlay.module.css";
import { DebtForm } from "./DebtForm";
import { DebtPaidForm } from "./DebtPaidForm";
import { ExpenseForm } from "./ExpenseForm";
import { TakenForm } from "./TakenForm";

type Step = "pick" | "DEBT" | "EXPENSE" | "TAKEN" | "DEBT_PAID";

const choices = [
  { id: "DEBT" as const, title: "Debt", detail: "Record a loan, gold, EMI, or other balance" },
  { id: "EXPENSE" as const, title: "Expense", detail: "Daily spending. Card purchases can raise a debt" },
  { id: "TAKEN" as const, title: "Taken", detail: "Money borrowed. Creates one linked debt" },
  { id: "DEBT_PAID" as const, title: "Debt Paid", detail: "A repayment. This is not an expense" },
];

export function TransactionWizard({
  open,
  onClose,
  initialStep = "pick",
  presetDebtId,
}: {
  open: boolean;
  onClose: () => void;
  initialStep?: Step;
  presetDebtId?: string;
}) {
  const [step, setStep] = useState<Step>(initialStep);
  const title =
    step === "pick" ? "Add a record" :
    step === "DEBT" ? "New debt" :
    step === "EXPENSE" ? "New expense" :
    step === "TAKEN" ? "Money taken" :
    "Debt paid";

  function close() {
    setStep(initialStep);
    onClose();
  }

  return (
    <Modal open={open} title={title} onClose={close}>
      {step === "pick" ? (
        <div className={styles.picker}>
          {choices.map((choice) => (
            <button key={choice.id} type="button" onClick={() => setStep(choice.id)}>
              <strong>{choice.title}</strong>
              <small>{choice.detail}</small>
            </button>
          ))}
        </div>
      ) : null}
      {step === "DEBT" ? <DebtForm onDone={close} /> : null}
      {step === "EXPENSE" ? <ExpenseForm onDone={close} /> : null}
      {step === "TAKEN" ? <TakenForm onDone={close} /> : null}
      {step === "DEBT_PAID" ? <DebtPaidForm presetDebtId={presetDebtId} onDone={close} /> : null}
    </Modal>
  );
}
