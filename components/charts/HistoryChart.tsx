"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMonthLabel } from "@/lib/dates";
import { formatCompactInr, formatInr } from "@/lib/money";
import styles from "@/components/dashboard/dashboard.module.css";

type Point = {
  month: string;
  totalDebt: number;
  debtExcludingLoanAndGold: number;
};

export function HistoryChart({
  title,
  data,
  dataKey,
  tone,
}: {
  title: string;
  data: Point[];
  dataKey: "totalDebt" | "debtExcludingLoanAndGold";
  tone: "debt" | "neutral";
}) {
  const rows = data.map((point) => ({
    ...point,
    label: formatMonthLabel(point.month).slice(0, 3),
  }));
  const color = tone === "debt" ? "var(--debt)" : "var(--accent)";

  return (
    <section className={styles.mini}>
      <h2>{title}</h2>
      <div className={styles.miniChart}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="label"
              interval={2}
              tick={{ fill: "var(--muted)", fontSize: 9 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(value: number) => formatCompactInr(value)}
              tick={{ fill: "var(--muted)", fontSize: 9 }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              formatter={(value) => formatInr(Number(value ?? 0))}
              labelFormatter={(label) => String(label)}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--line)",
                borderRadius: 12,
                color: "var(--ink)",
              }}
            />
            <Line type="monotone" dataKey={dataKey} name={title} stroke={color} strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
