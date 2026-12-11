"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonthLabel } from "@/lib/dates";
import { formatCompactInr, formatInr } from "@/lib/money";
import styles from "@/components/dashboard/dashboard.module.css";

export function ExpenseChart({ points }: { points: { month: string; total: number }[] }) {
  const hasData = points.some((point) => point.total > 0);
  const rows = points.map((point) => ({ ...point, label: formatMonthLabel(point.month) }));

  return (
    <section className={styles.panel}>
      <h2>Monthly expenses</h2>
      <p className="muted">Expense totals by calendar month in India time. Debt payments are excluded.</p>
      {hasData ? (
        <div className={styles.chart}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(value: number) => formatCompactInr(value)} tick={{ fill: "var(--muted)", fontSize: 12 }} axisLine={false} tickLine={false} width={72} />
              <Tooltip
                formatter={(value) => formatInr(Number(value ?? 0))}
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12 }}
              />
              <Line type="monotone" dataKey="total" name="Expenses" stroke="var(--accent)" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="empty">No expenses in this 12-month window.</div>
      )}
    </section>
  );
}
