"use client";

import { useRouter } from "next/navigation";
import { DEBT_CATEGORIES, DEBT_CATEGORY_LABELS, TAKEN_SOURCES, TAKEN_SOURCE_LABELS } from "@/lib/constants";
import { todayCivilDate } from "@/lib/dates";
import { sendJson } from "@/lib/client-api";
import { Field } from "./Field";
import { useFormError } from "./useFormError";

export function TakenForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const form = useFormError();

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    form.setPending(true);
    form.setError("");
    form.setFields({});
    try {
      await sendJson("/api/taken", "POST", {
        amount: String(data.get("amount") ?? ""),
        description: String(data.get("description") ?? ""),
        source: String(data.get("source") ?? ""),
        date: String(data.get("date") ?? ""),
        dueDate: String(data.get("dueDate") ?? ""),
        interestRate: String(data.get("interestRate") ?? ""),
        category: String(data.get("category") ?? "OTHER"),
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
      <Field label="Amount" name="taken-amount" error={form.fields.amount}>
        <input id="taken-amount" name="amount" inputMode="decimal" required placeholder="0.00" />
      </Field>
      <Field label="From where" name="taken-source" error={form.fields.source}>
        <select id="taken-source" name="source" defaultValue="FRIEND">
          {TAKEN_SOURCES.map((source) => (
            <option key={source} value={source}>{TAKEN_SOURCE_LABELS[source]}</option>
          ))}
        </select>
      </Field>
      <Field label="Debt category" name="taken-category" error={form.fields.category}>
        <select id="taken-category" name="category" defaultValue="OTHER">
          {DEBT_CATEGORIES.map((category) => (
            <option key={category} value={category}>{DEBT_CATEGORY_LABELS[category]}</option>
          ))}
        </select>
      </Field>
      <Field label="Description" name="taken-description" error={form.fields.description}>
        <input id="taken-description" name="description" maxLength={500} />
      </Field>
      <Field label="Date" name="taken-date" error={form.fields.date}>
        <input id="taken-date" name="date" type="date" required defaultValue={todayCivilDate()} />
      </Field>
      <Field label="Due date" name="taken-due" error={form.fields.dueDate}>
        <input id="taken-due" name="dueDate" type="date" />
      </Field>
      <Field label="Interest rate (%)" name="taken-rate" error={form.fields.interestRate}>
        <input id="taken-rate" name="interestRate" inputMode="decimal" placeholder="Optional" />
      </Field>
      {form.error ? <p className="form-error">{form.error}</p> : null}
      <button className="button" type="submit" disabled={form.pending}>{form.pending ? "Saving…" : "Record money taken"}</button>
    </form>
  );
}
