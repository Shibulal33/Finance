import Link from "next/link";
import { connection } from "next/server";
import { pageHref, Pagination } from "@/components/common/Pagination";
import { DeleteButton, EditDebtButton } from "@/components/forms/RecordActions";
import { getCurrentUser } from "@/lib/auth";
import { DEBT_CATEGORIES, DEBT_CATEGORY_LABELS, DEBT_STATUSES, DEBT_STATUS_LABELS } from "@/lib/constants";
import { debtListQuery } from "@/lib/query";
import { formatInr } from "@/lib/money";
import { toSearchParams, type SearchParams } from "@/lib/search";
import { listDebts } from "@/services/debtService";

export const metadata = { title: "Debts" };
export const instant = false;

export default async function DebtsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await connection();
  const user = await getCurrentUser();
  const params = await searchParams;
  const query = debtListQuery(toSearchParams(params));
  const result = await listDebts(user.id, query);
  const preserved = {
    q: query.q || undefined,
    category: query.category,
    status: query.status,
    exclude: query.exclude.length ? query.exclude.join(",") : undefined,
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Debts</h1>
          <p className="lede">Original amount, amount paid, and what is still outstanding. A debt is paid only when the balance reaches zero.</p>
        </div>
      </header>
      <form className="filters" method="get">
        <label className="field">
          <span>Search</span>
          <input name="q" defaultValue={query.q} placeholder="Description" />
        </label>
        <label className="field">
          <span>Category</span>
          <select name="category" defaultValue={query.category ?? ""}>
            <option value="">All</option>
            {DEBT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{DEBT_CATEGORY_LABELS[category]}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={query.status ?? ""}>
            <option value="">All</option>
            {DEBT_STATUSES.map((status) => (
              <option key={status} value={status}>{DEBT_STATUS_LABELS[status]}</option>
            ))}
          </select>
        </label>
        {query.exclude.length > 0 ? <input type="hidden" name="exclude" value={query.exclude.join(",")} /> : null}
        <button className="button" type="submit">Apply</button>
        <Link className="button-ghost" href="/debts">Clear</Link>
      </form>
      {query.exclude.length > 0 ? <p className="muted">Showing debts that are not {query.exclude.map((item) => DEBT_CATEGORY_LABELS[item]).join(" or ").toLowerCase()}.</p> : null}
      {result.items.length === 0 ? (
        <div className="empty">
          <h2>No debts match</h2>
          <p className="muted">Use the plus button to record a debt or money you have taken.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Category</th>
                <th>Original</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Opened</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((debt) => (
                <tr key={debt.id}>
                  <td data-label="Description"><Link href={`/debts/${debt.id}`}>{debt.description || "Untitled debt"}</Link></td>
                  <td data-label="Category">{DEBT_CATEGORY_LABELS[debt.category]}</td>
                  <td data-label="Original" className="amount">{formatInr(debt.originalAmount)}</td>
                  <td data-label="Paid" className="amount pay">{formatInr(debt.amountPaid)}</td>
                  <td data-label="Outstanding" className="amount debt">{formatInr(debt.outstandingAmount)}</td>
                  <td data-label="Opened">{debt.createdDate}</td>
                  <td data-label="Status"><span className={`badge ${debt.status === "PAID" ? "paid" : "debt"}`}>{DEBT_STATUS_LABELS[debt.status]}</span></td>
                  <td data-label="Actions" className="actions">
                    <Link className="button-ghost" href={`/debts/${debt.id}`}>View</Link>
                    <EditDebtButton debt={debt} />
                    <DeleteButton url={`/api/debts/${debt.id}`} confirmText="Delete this debt? This is only allowed when it has no repayments or later charges." />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref("/debts", preserved, page)} />
    </div>
  );
}
