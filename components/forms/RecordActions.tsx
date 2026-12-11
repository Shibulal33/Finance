"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/common/Modal";
import { sendJson } from "@/lib/client-api";
import type { DebtDto, TransactionDto } from "@/types";
import { DebtForm } from "./DebtForm";
import { DebtPaidForm } from "./DebtPaidForm";
import { ExpenseForm } from "./ExpenseForm";

export function DeleteButton({ url, confirmText }: { url: string; confirmText: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    if (!window.confirm(confirmText)) return;
    setPending(true);
    setError("");
    try {
      await sendJson(url, "DELETE");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete");
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="actions">
      <button type="button" className="button-danger" onClick={onClick} disabled={pending}>
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error ? <span className="form-error">{error}</span> : null}
    </span>
  );
}

export function EditDebtButton({ debt }: { debt: DebtDto }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button-ghost" onClick={() => setOpen(true)}>Edit</button>
      <Modal open={open} title="Edit debt" onClose={() => setOpen(false)}>
        <DebtForm debt={debt} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

export function EditTransactionButton({ transaction }: { transaction: TransactionDto }) {
  const [open, setOpen] = useState(false);
  const title =
    transaction.type === "EXPENSE" ? "Edit expense" :
    transaction.type === "DEBT_PAID" ? "Edit debt payment" :
    "Edit linked debt";

  return (
    <>
      <button type="button" className="button-ghost" onClick={() => setOpen(true)}>Edit</button>
      <Modal open={open} title={title} onClose={() => setOpen(false)}>
        {transaction.type === "EXPENSE" ? <ExpenseForm expense={transaction} onDone={() => setOpen(false)} /> : null}
        {transaction.type === "DEBT_PAID" ? <DebtPaidForm payment={transaction} onDone={() => setOpen(false)} /> : null}
        {transaction.type === "DEBT" || transaction.type === "TAKEN" ? (
          <LinkedDebtEditor transaction={transaction} onDone={() => setOpen(false)} />
        ) : null}
      </Modal>
    </>
  );
}

function LinkedDebtEditor({ transaction, onDone }: { transaction: TransactionDto; onDone: () => void }) {
  const [debt, setDebt] = useState<DebtDto | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const debtId = transaction.debtId;
    if (!debtId) return;
    let cancelled = false;
    fetch(`/api/debts/${debtId}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load debt");
        if (!cancelled) setDebt(data.debt as DebtDto);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Could not load debt");
      });
    return () => {
      cancelled = true;
    };
  }, [transaction.debtId]);

  if (!transaction.debtId) return <p className="form-error">This record is not linked to a debt.</p>;
  if (error) return <p className="form-error">{error}</p>;
  if (!debt) return <p className="muted">Loading debt…</p>;
  return <DebtForm debt={debt} onDone={onDone} />;
}
