"use client";

import Link from "next/link";
import styles from "./dashboard.module.css";

const SHORT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function shortMonth(monthKey: string) {
  const [year, month] = monthKey.split("-");
  const name = SHORT_MONTHS[Number(month) - 1] ?? month;
  return `${name} ${year}`;
}

export function MonthNav({
  month,
  previousMonth,
  nextMonth,
}: {
  month: string;
  previousMonth: string;
  nextMonth: string;
}) {
  return (
    <form className={styles.month} action="/dashboard">
      <Link className={styles.monthStep} href={`/dashboard?month=${previousMonth}`} aria-label="Previous month">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <label className={styles.monthField}>
        <span className={styles.monthText}>{shortMonth(month)}</span>
        <input
          key={month}
          type="month"
          name="month"
          defaultValue={month}
          aria-label="Selected month"
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        />
      </label>
      <Link className={styles.monthStep} href={`/dashboard?month=${nextMonth}`} aria-label="Next month">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M7.5 4.5 13 10l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </form>
  );
}
