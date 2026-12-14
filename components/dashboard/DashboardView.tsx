import Link from "next/link";
import { HistoryChart } from "@/components/charts/HistoryChart";
import { formatInr } from "@/lib/money";
import type { DashboardData } from "@/types";
import { MonthNav } from "./MonthNav";
import styles from "./dashboard.module.css";

export function DashboardView({ data }: { data: DashboardData }) {
  return (
    <div className="page">
      <section className={styles.block} aria-label="Overall">
        <h2 className={styles.sectionTitle}>Overall</h2>
        <section className={styles.rounds} aria-label="Outstanding debt">
        <Link className={styles.roundLink} href="/debts" aria-label="Total debt, all outstanding balances">
          <span className={`${styles.round} ${styles.debtRound}`}>
            <span className={styles.roundLabel}>Total debt</span>
            <strong>{formatInr(data.totalDebt)}</strong>
            <span className={styles.hint}>All balances</span>
          </span>
        </Link>
        <Link className={styles.roundLink} href="/debts?exclude=LOAN,GOLD" aria-label="Debt excluding loan and gold">
          <span className={`${styles.round} ${styles.neutralRound}`}>
            <span className={styles.roundLabel}>No loan or gold</span>
            <strong>{formatInr(data.debtExcludingLoanAndGold)}</strong>
            <span className={styles.hint}>EMI and other</span>
          </span>
        </Link>
        </section>
      </section>

      <MonthNav month={data.month} previousMonth={data.previousMonth} nextMonth={data.nextMonth} />

      <Link
        className={styles.strip}
        href={`/expenses?month=${data.month}`}
        aria-label={`Expense for ${data.monthLabel}. Repayments are not included.`}
      >
        <span className={styles.stripText}>
          <span className={styles.roundLabel}>Expense</span>
          <span className={styles.hint}>{data.monthLabel}</span>
        </span>
        <strong>{formatInr(data.monthlyExpense)}</strong>
      </Link>

      <section className={styles.pair} aria-label="Selected month">
        <Link className={styles.miniStat} href={`/transactions?type=TAKEN&month=${data.month}`} aria-label={`Money taken during ${data.monthLabel}`}>
          <span className={styles.roundLabel}>Taken</span>
          <strong className={styles.taken}>{formatInr(data.moneyTaken)}</strong>
        </Link>
        <Link className={styles.miniStat} href={`/transactions?type=DEBT_PAID&month=${data.month}`} aria-label={`Debt paid during ${data.monthLabel}. These are not expenses.`}>
          <span className={styles.roundLabel}>Debt paid</span>
          <strong className={styles.paid}>{formatInr(data.debtPaid)}</strong>
        </Link>
      </section>

      <section className={styles.block} aria-label="Overall history">
        <h2 className={styles.sectionTitle}>Overall history</h2>
        <section className={styles.charts} aria-label="Debt history">
        {data.hasBalanceHistory ? (
          <>
            <HistoryChart title="Total debt" data={data.history} dataKey="totalDebt" tone="debt" />
            <HistoryChart title="No loan or gold" data={data.history} dataKey="debtExcludingLoanAndGold" tone="neutral" />
          </>
        ) : (
          <div className="empty">
            <h2>No debt history yet</h2>
            <p className="muted">Add a debt, borrowed amount, or credit card purchase to see how the balance changes.</p>
          </div>
        )}
        </section>
      </section>
    </div>
  );
}
