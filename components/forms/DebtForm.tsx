"use client";

import { useRouter } from "next/navigation";
import { DEBT_CATEGORIES, DEBT_CATEGORY_LABELS } from "@/lib/constants";
import { todayCivilDate } from "@/lib/dates";
import { sendJson } from "@/lib/client-api";
import { formatBasisPoints, formatPaiseInput } from "@/lib/money";
import type { DebtDto } from "@/types";
import { Field } from "./Field";
import { useFormError } from "./useFormError";

export function DebtForm({
  debt,
  onDone,
}: {
  debt?: DebtDto;
  onDone: () => void;
}) {
  const router = useRouter();
  const form = useFormError();
  const editing = Boolean(debt);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    form.setPending(true);
    form.setError("");
    form.setFields({});
    try {
      await sendJson(editing ? `/api/debts/${debt?.id}` : "/api/debts", editing ? "PATCH" : "POST", {
        amount: String(data.get("amount") ?? ""),
        category: String(data.get("category") ?? ""),
        description: String(data.get("description") ?? ""),
        date: String(data.get("date") ?? ""),
        source: String(data.get("source") ?? ""),
        dueDate: String(data.get("dueDate") ?? ""),
        interestRate: String(data.get("interestRate") ?? ""),
      });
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
      <Field label="Amount" name="amount" error={form.fields.amount}>
        <input id="amount" name="amount" inputMode="decimal" required defaultValue={debt ? formatPaiseInput(debt.originalAmount) : ""} placeholder="0.00" />
      </Field>
      <Field label="Category" name="category" error={form.fields.category}>
        <select id="category" name="category" defaultValue={debt?.category ?? "OTHER"}>
          {DEBT_CATEGORIES.map((category) => (
            <option key={category} value={category}>{DEBT_CATEGORY_LABELS[category]}</option>
          ))}
        </select>
      </Field>
      <Field label="Description" name="description" error={form.fields.description}>
        <input id="description" name="description" defaultValue={debt?.description ?? ""} maxLength={500} />
      </Field>
      <Field label="Date" name="date" error={form.fields.date}>
        <input id="date" name="date" type="date" required defaultValue={debt?.createdDate ?? todayCivilDate()} />
      </Field>
      {editing ? (
        <>
          <Field label="Source" name="source" error={form.fields.source}>
            <input id="source" name="source" defaultValue={debt?.source ?? ""} maxLength={120} />
          </Field>
          <Field label="Due date" name="dueDate" error={form.fields.dueDate}>
            <input id="dueDate" name="dueDate" type="date" defaultValue={debt?.dueDate ?? ""} />
          </Field>
          <Field label="Interest rate (%)" name="interestRate" error={form.fields.interestRate}>
            <input id="interestRate" name="interestRate" inputMode="decimal" defaultValue={formatBasisPoints(debt?.interestRate)} placeholder="Optional" />
          </Field>
        </>
      ) : null}
      {form.error ? <p className="form-error">{form.error}</p> : null}
      <button className="button" type="submit" disabled={form.pending}>{form.pending ? "Saving…" : editing ? "Save debt" : "Add debt"}</button>
    </form>
  );
}
