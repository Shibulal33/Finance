import Link from "next/link";
import { connection } from "next/server";
import { ExpenseChart } from "@/components/charts/ExpenseChart";
import { pageHref, Pagination } from "@/components/common/Pagination";
import { DeleteButton, EditTransactionButton } from "@/components/forms/RecordActions";
import { getCurrentUser } from "@/lib/auth";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS, PAYMENT_METHODS, PAYMENT_METHOD_LABELS, type ExpenseCategory } from "@/lib/constants";
import { expenseListQuery } from "@/lib/query";
import { formatInr } from "@/lib/money";
import { toSearchParams, type SearchParams } from "@/lib/search";
import { getExpenseReport, listExpenses } from "@/services/expenseService";

export const metadata = { title: "Expenses" };
export const instant = false;

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await connection();
  const user = await getCurrentUser();
  const params = await searchParams;
  const query = expenseListQuery(toSearchParams(params));
  const [result, report] = await Promise.all([
    listExpenses(user.id, query),
    getExpenseReport(user.id, query),
  ]);
  const preserved = {
    q: query.q || undefined,
    category: query.category,
    paymentMethod: query.paymentMethod,
    month: query.month,
    from: query.from,
    to: query.to,
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Expenses</h1>
          <p className="lede">Spending only. Debt repayments stay out of these totals.</p>
        </div>
      </header>
      <form className="filters" method="get">
        <label className="field"><span>Search</span><input name="q" defaultValue={query.q} placeholder="Description" /></label>
        <label className="field"><span>Month</span><input name="month" type="month" defaultValue={query.month ?? ""} /></label>
        <label className="field"><span>From</span><input name="from" type="date" defaultValue={query.from ?? ""} /></label>
        <label className="field"><span>To</span><input name="to" type="date" defaultValue={query.to ?? ""} /></label>
        <label className="field">
          <span>Category</span>
          <select name="category" defaultValue={query.category ?? ""}>
            <option value="">All</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>{EXPENSE_CATEGORY_LABELS[category]}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Payment method</span>
          <select name="paymentMethod" defaultValue={query.paymentMethod ?? ""}>
            <option value="">All</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>{PAYMENT_METHOD_LABELS[method]}</option>
            ))}
          </select>
        </label>
        <button className="button" type="submit">Apply</button>
        <Link className="button-ghost" href="/expenses">Clear</Link>
      </form>
      <section className="split">
        <ExpenseChart points={report.monthly} />
        <section className="empty">
          <h2>Category summary</h2>
          <p className="amount">{formatInr(report.total)}</p>
          {report.byCategory.length === 0 ? (
            <p className="muted">No expenses for these filters.</p>
          ) : (
            <div className="summary-list">
              {report.byCategory.map((row) => (
                <div key={row.category}>
                  <span>{EXPENSE_CATEGORY_LABELS[row.category as ExpenseCategory] ?? row.category}</span>
                  <strong className="amount">{formatInr(row.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>
      {result.items.length === 0 ? (
        <div className="empty">
          <h2>No expenses</h2>
          <p className="muted">Record spending with the plus button. A normal expense does not become debt unless you pay by credit card.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Linked debt</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((expense) => (
                <tr key={expense.id}>
                  <td data-label="Date">{expense.date}</td>
                  <td data-label="Description">{expense.description || "—"}</td>
                  <td data-label="Category">{EXPENSE_CATEGORY_LABELS[expense.category as ExpenseCategory] ?? expense.category}</td>
                  <td data-label="Method">{PAYMENT_METHOD_LABELS[expense.paymentMethod as keyof typeof PAYMENT_METHOD_LABELS] ?? expense.paymentMethod}</td>
                  <td data-label="Amount" className="amount">{formatInr(expense.amount)}</td>
                  <td data-label="Linked debt">{expense.debtId ? <Link href={`/debts/${expense.debtId}`}>{expense.debtDescription || "Debt"}</Link> : "—"}</td>
                  <td data-label="Actions" className="actions">
                    <EditTransactionButton transaction={expense} />
                    <DeleteButton url={`/api/expenses/${expense.id}`} confirmText="Delete this expense? A linked card purchase will also reduce that debt." />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref("/expenses", preserved, page)} />
    </div>
  );
}
