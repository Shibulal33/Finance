import Link from "next/link";
import { connection } from "next/server";
import { pageHref, Pagination } from "@/components/common/Pagination";
import { DeleteButton, EditTransactionButton } from "@/components/forms/RecordActions";
import { getCurrentUser } from "@/lib/auth";
import {
  DEBT_CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_CATEGORY_LABELS,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_LABELS,
  type DebtCategory,
  type ExpenseCategory,
  type PaymentCategory,
} from "@/lib/constants";
import { transactionListQuery } from "@/lib/query";
import { formatInr } from "@/lib/money";
import { toSearchParams, type SearchParams } from "@/lib/search";
import { listTransactions } from "@/services/transactionService";
import type { TransactionDto } from "@/types";

export const metadata = { title: "Transactions" };
export const instant = false;

function categoryLabel(transaction: TransactionDto) {
  if (transaction.type === "EXPENSE" && transaction.category in EXPENSE_CATEGORY_LABELS) {
    return EXPENSE_CATEGORY_LABELS[transaction.category as ExpenseCategory];
  }
  if (transaction.type === "DEBT_PAID" && transaction.category in PAYMENT_CATEGORY_LABELS) {
    return PAYMENT_CATEGORY_LABELS[transaction.category as PaymentCategory];
  }
  if (transaction.category in DEBT_CATEGORY_LABELS) {
    return DEBT_CATEGORY_LABELS[transaction.category as DebtCategory];
  }
  return transaction.category || "—";
}

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await connection();
  const user = await getCurrentUser();
  const params = await searchParams;
  const query = transactionListQuery(toSearchParams(params));
  const result = await listTransactions(user.id, query);
  const preserved = {
    q: query.q || undefined,
    type: query.type,
    month: query.month,
    from: query.from,
    to: query.to,
    sort: query.sort === "oldest" ? "oldest" : undefined,
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Transaction history</h1>
          <p className="lede">Debt, expenses, money taken, and repayments. Each row uses its transaction date.</p>
        </div>
      </header>
      <form className="filters" method="get">
        <label className="field"><span>Search</span><input name="q" defaultValue={query.q} placeholder="Description" /></label>
        <label className="field">
          <span>Type</span>
          <select name="type" defaultValue={query.type ?? ""}>
            <option value="">All</option>
            {TRANSACTION_TYPES.map((type) => (
              <option key={type} value={type}>{TRANSACTION_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </label>
        <label className="field"><span>Month</span><input name="month" type="month" defaultValue={query.month ?? ""} /></label>
        <label className="field"><span>From</span><input name="from" type="date" defaultValue={query.from ?? ""} /></label>
        <label className="field"><span>To</span><input name="to" type="date" defaultValue={query.to ?? ""} /></label>
        <label className="field">
          <span>Sort</span>
          <select name="sort" defaultValue={query.sort}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
        <button className="button" type="submit">Apply</button>
        <Link className="button-ghost" href="/transactions">Clear</Link>
      </form>
      {result.total === 0 ? (
        <div className="empty">
          <h2>No transactions</h2>
          <p className="muted">Records you add will show up here, twenty at a time.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Linked debt</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((transaction) => (
                <tr key={transaction.id}>
                  <td data-label="Date">{transaction.date}</td>
                  <td data-label="Type"><span className={`badge ${transaction.type === "DEBT_PAID" ? "pay" : transaction.type === "EXPENSE" ? "" : "debt"}`}>{TRANSACTION_TYPE_LABELS[transaction.type]}</span></td>
                  <td data-label="Description">{transaction.description || "—"}</td>
                  <td data-label="Category">{categoryLabel(transaction)}</td>
                  <td data-label="Amount" className={`amount ${transaction.type === "DEBT_PAID" ? "pay" : transaction.type === "EXPENSE" ? "" : "debt"}`}>{formatInr(transaction.amount)}</td>
                  <td data-label="Linked debt">
                    {transaction.debtId ? (
                      <Link href={`/debts/${transaction.debtId}`}>
                        {transaction.debtDescription || "Debt"}
                        {transaction.debtCategory ? ` · ${DEBT_CATEGORY_LABELS[transaction.debtCategory]}` : ""}
                      </Link>
                    ) : "—"}
                  </td>
                  <td data-label="Actions" className="actions">
                    <EditTransactionButton transaction={transaction} />
                    <DeleteButton url={`/api/transactions/${transaction.id}`} confirmText="Delete this transaction? Linked balances will be recalculated." />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(page) => pageHref("/transactions", preserved, page)} />
    </div>
  );
}
