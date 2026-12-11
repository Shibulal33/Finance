"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PAYMENT_CATEGORIES, PAYMENT_CATEGORY_LABELS, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { todayCivilDate } from "@/lib/dates";
import { sendJson } from "@/lib/client-api";
import { formatInr, formatPaiseInput } from "@/lib/money";
import type { TransactionDto } from "@/types";
import { Field } from "./Field";
import { useDebtOptions } from "./useDebtOptions";
import { useFormError } from "./useFormError";

export function DebtPaidForm({
  payment,
  presetDebtId,
  onDone,
}: {
  payment?: TransactionDto;
  presetDebtId?: string;
  onDone: () => void;
}) {
  const router = useRouter();
  const form = useFormError();
  const initialDebt = payment?.debtId || presetDebtId || "";
  const [debtId, setDebtId] = useState(initialDebt);
  const options = useDebtOptions(true, initialDebt || undefined);
  const editing = Boolean(payment);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    form.setPending(true);
    form.setError("");
    form.setFields({});
    const payload = {
      amount: String(data.get("amount") ?? ""),
      debtId: String(data.get("debtId") ?? ""),
      category: String(data.get("category") ?? ""),
      source: String(data.get("source") ?? ""),
      description: String(data.get("description") ?? ""),
      paymentMethod: String(data.get("paymentMethod") ?? ""),
      date: String(data.get("date") ?? ""),
    };
    try {
      const url = editing ? `/api/transactions/${payment?.id}` : presetDebtId ? `/api/debts/${presetDebtId}/repayments` : "/api/debt-payments";
      await sendJson(url, editing ? "PATCH" : "POST", payload);
      router.refresh();
      onDone();
    } catch (caught) {
      form.fail(caught);
    } finally {
      form.setPending(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={onSubmit}>
      <Field label="Amount" name="paid-amount" error={form.fields.amount}>
        <input id="paid-amount" name="amount" inputMode="decimal" required defaultValue={payment ? formatPaiseInput(payment.amount) : ""} placeholder="0.00" />
      </Field>
      <Field label="Debt" name="paid-debt" error={form.fields.debtId}>
        <select id="paid-debt" name="debtId" value={debtId} onChange={(event) => setDebtId(event.target.value)}>
          <option value="">Not linked to a specific debt</option>
          {options.debts.map((debt) => (
            <option key={debt.id} value={debt.id}>
              {(debt.description || "Untitled debt")} · {formatInr(debt.outstandingAmount)} outstanding
            </option>
          ))}
        </select>
      </Field>
      {options.loading ? <p className="muted">Loading debts…</p> : null}
      {options.error ? <p className="form-error">{options.error}</p> : null}
      <p className="muted">An unlinked payment is recorded, but it does not reduce a debt. Linked payments cannot exceed the outstanding balance.</p>
      <Field label="Payment category" name="paid-category" error={form.fields.category}>
        <select id="paid-category" name="category" defaultValue={payment?.category || "OTHER"}>
          {PAYMENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>{PAYMENT_CATEGORY_LABELS[category]}</option>
          ))}
        </select>
      </Field>
      <Field label="Paid to / source" name="paid-source" error={form.fields.source}>
        <input id="paid-source" name="source" defaultValue={payment?.source ?? ""} maxLength={120} />
      </Field>
      <Field label="Payment method" name="paid-method" error={form.fields.paymentMethod}>
        <select id="paid-method" name="paymentMethod" defaultValue={payment?.paymentMethod || "UPI"}>
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>{PAYMENT_METHOD_LABELS[method]}</option>
          ))}
        </select>
      </Field>
      <Field label="Description" name="paid-description" error={form.fields.description}>
        <input id="paid-description" name="description" defaultValue={payment?.description ?? ""} maxLength={500} />
      </Field>
      <Field label="Date" name="paid-date" error={form.fields.date}>
        <input id="paid-date" name="date" type="date" required defaultValue={payment?.date ?? todayCivilDate()} />
      </Field>
      {form.error ? <p className="form-error">{form.error}</p> : null}
      <button className="button" type="submit" disabled={form.pending}>{form.pending ? "Saving…" : editing ? "Save payment" : "Record debt paid"}</button>
    </form>
  );
}
