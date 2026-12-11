import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RepayButton } from "@/components/debts/RepayButton";
import { DeleteButton, EditDebtButton } from "@/components/forms/RecordActions";
import { getCurrentUser } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { DEBT_CATEGORY_LABELS, DEBT_STATUS_LABELS, PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/constants";
import { formatBasisPoints, formatInr } from "@/lib/money";
import { getDebt } from "@/services/debtService";

export const metadata = { title: "Debt" };
export const instant = false;

export default async function DebtDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const user = await getCurrentUser();
  const { id } = await params;

  let debt;
  try {
    debt = await getDebt(user.id, id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }

  const rate = formatBasisPoints(debt.interestRate);
  return (
      <div className="page">
        <header className="page-head">
          <div>
            <p className="muted"><Link href="/debts">Debts</Link></p>
            <h1>{debt.description || "Untitled debt"}</h1>
            <p className="lede">{DEBT_CATEGORY_LABELS[debt.category]} · opened {debt.createdDate}</p>
          </div>
          <div className="actions">
            <RepayButton debtId={debt.id} />
            <EditDebtButton debt={debt} />
            <DeleteButton url={`/api/debts/${debt.id}`} confirmText="Delete this debt? This is only allowed when it has no repayments or later charges." />
          </div>
        </header>
        <section className="card-grid three">
          <article className="empty"><span className="muted">Original</span><strong className="amount">{formatInr(debt.originalAmount)}</strong></article>
          <article className="empty"><span className="muted">Paid</span><strong className="amount pay">{formatInr(debt.amountPaid)}</strong></article>
          <article className="empty"><span className="muted">Outstanding</span><strong className="amount debt">{formatInr(debt.outstandingAmount)}</strong></article>
        </section>
        <section className="empty">
          <p><span className={`badge ${debt.status === "PAID" ? "paid" : "debt"}`}>{DEBT_STATUS_LABELS[debt.status]}</span></p>
          <p className="muted">Status becomes Paid only when the outstanding balance is zero.</p>
          {debt.source ? <p>Source: {debt.source}</p> : null}
          {debt.dueDate ? <p>Due: {debt.dueDate}</p> : null}
          {rate ? <p>Interest: {rate}% (recorded only, not accrued)</p> : null}
        </section>
        <section className="page">
          <h2>Repayment history</h2>
          {debt.repayments.length === 0 ? (
            <div className="empty">No repayments yet.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {debt.repayments.map((repayment) => (
                    <tr key={repayment.id}>
                      <td data-label="Date">{repayment.paymentDate}</td>
                      <td data-label="Amount" className="amount pay">{formatInr(repayment.amount)}</td>
                      <td data-label="Method">{PAYMENT_METHOD_LABELS[repayment.paymentMethod as PaymentMethod] ?? (repayment.paymentMethod || "—")}</td>
                      <td data-label="Description">{repayment.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
  );
}
