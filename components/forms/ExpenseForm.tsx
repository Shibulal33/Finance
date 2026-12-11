"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { todayCivilDate } from "@/lib/dates";
import { sendJson } from "@/lib/client-api";
import { formatInr, formatPaiseInput } from "@/lib/money";
import type { TransactionDto } from "@/types";
import { Field } from "./Field";
import { useDebtOptions } from "./useDebtOptions";
import { useFormError } from "./useFormError";

export function ExpenseForm({
  expense,
  onDone,
}: {
  expense?: TransactionDto;
  onDone: () => void;
}) {
  const router = useRouter();
  const form = useFormError();
  const [method, setMethod] = useState(expense?.paymentMethod || "CASH");
  const [cardChoice, setCardChoice] = useState(expense?.debtId ? expense.debtId : "__new__");
  const options = useDebtOptions(method === "CREDIT_CARD", expense?.debtId ?? undefined);
  const editing = Boolean(expense);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const paymentMethod = String(data.get("paymentMethod") ?? "");
    const choice = String(data.get("cardChoice") ?? "");
    form.setPending(true);
    form.setError("");
    form.setFields({});
    try {
      await sendJson(editing ? `/api/expenses/${expense?.id}` : "/api/expenses", editing ? "PATCH" : "POST", {
        amount: String(data.get("amount") ?? ""),
        category: String(data.get("category") ?? ""),
        description: String(data.get("description") ?? ""),
        paymentMethod,
        date: String(data.get("date") ?? ""),
        debtId: paymentMethod === "CREDIT_CARD" && choice !== "__new__" ? choice : "",
        createCardDebt: paymentMethod === "CREDIT_CARD" && choice === "__new__",
        cardName: String(data.get("cardName") ?? ""),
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
      <Field label="Amount" name="expense-amount" error={form.fields.amount}>
        <input id="expense-amount" name="amount" inputMode="decimal" required defaultValue={expense ? formatPaiseInput(expense.amount) : ""} placeholder="0.00" />
      </Field>
      <Field label="Category" name="expense-category" error={form.fields.category}>
        <select id="expense-category" name="category" defaultValue={expense?.category || "FOOD"}>
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category} value={category}>{EXPENSE_CATEGORY_LABELS[category]}</option>
          ))}
        </select>
      </Field>
      <Field label="Payment method" name="expense-method" error={form.fields.paymentMethod}>
        <select id="expense-method" name="paymentMethod" value={method} onChange={(event) => setMethod(event.target.value)}>
          {PAYMENT_METHODS.map((item) => (
            <option key={item} value={item}>{PAYMENT_METHOD_LABELS[item]}</option>
          ))}
        </select>
      </Field>
      {method === "CREDIT_CARD" ? (
        <>
          <Field label="Credit card debt" name="cardChoice" error={form.fields.debtId}>
            <select id="cardChoice" name="cardChoice" value={cardChoice} onChange={(event) => setCardChoice(event.target.value)}>
              <option value="__new__">Create credit card debt</option>
              {options.debts.map((debt) => (
                <option key={debt.id} value={debt.id}>
                  {(debt.description || "Untitled debt")} · {formatInr(debt.outstandingAmount)} outstanding
                </option>
              ))}
            </select>
          </Field>
          {options.loading ? <p className="muted">Loading debts…</p> : null}
          {options.error ? <p className="form-error">{options.error}</p> : null}
          {cardChoice === "__new__" ? (
            <Field label="Card name" name="cardName">
              <input id="cardName" name="cardName" defaultValue="Credit Card" maxLength={120} />
            </Field>
          ) : null}
          <p className="muted">This purchase is an expense and also increases the selected debt. Paying the card later is Debt Paid, not another expense.</p>
        </>
      ) : null}
      <Field label="Description" name="expense-description" error={form.fields.description}>
        <input id="expense-description" name="description" defaultValue={expense?.description ?? ""} maxLength={500} />
      </Field>
      <Field label="Date" name="expense-date" error={form.fields.date}>
        <input id="expense-date" name="date" type="date" required defaultValue={expense?.date ?? todayCivilDate()} />
      </Field>
      {form.error ? <p className="form-error">{form.error}</p> : null}
      <button className="button" type="submit" disabled={form.pending}>{form.pending ? "Saving…" : editing ? "Save expense" : "Add expense"}</button>
    </form>
  );
}
