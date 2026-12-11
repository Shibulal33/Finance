import { describe, expect, it } from "vitest";
import { monthlyDebtSeries, outstandingAt } from "@/lib/calculations/history";
import { balanceDeltaForCreate } from "@/lib/calculations/ledgerRules";
import { sumByType } from "@/lib/calculations/summary";
import { assertCanPay, deriveStatus } from "@/lib/calculations/status";
import { monthBounds, parseCivilDate, trailingMonthKeys } from "@/lib/dates";

describe("historical debt balances", () => {
  const loan = parseCivilDate("2026-01-15");
  const events = [
    { debtId: "loan", category: "LOAN" as const, date: loan, deltaPaise: 10_000_000 },
    { debtId: "gold", category: "GOLD" as const, date: loan, deltaPaise: 5_000_000 },
    { debtId: "emi", category: "EMI" as const, date: parseCivilDate("2026-01-20"), deltaPaise: 2_000_000 },
    { debtId: "other", category: "OTHER" as const, date: parseCivilDate("2026-02-01"), deltaPaise: 1_000_000 },
    { debtId: "emi", category: "EMI" as const, date: parseCivilDate("2026-03-10"), deltaPaise: -500_000 },
  ];

  it("keeps a March repayment out of the February balance", () => {
    const series = monthlyDebtSeries(events, trailingMonthKeys("2026-03", 3));
    expect(series[0]).toMatchObject({ month: "2026-01", totalDebt: 17_000_000, debtExcludingLoanAndGold: 2_000_000 });
    expect(series[1]).toMatchObject({ month: "2026-02", totalDebt: 18_000_000, debtExcludingLoanAndGold: 3_000_000 });
    expect(series[2]).toMatchObject({ month: "2026-03", totalDebt: 17_500_000, debtExcludingLoanAndGold: 2_500_000 });
  });

  it("does not treat a future event as already outstanding", () => {
    expect(outstandingAt(events, monthBounds("2026-02").end)).toBe(18_000_000);
  });
});

describe("ledger posting rules", () => {
  it("posts borrowed money once", () => {
    expect(balanceDeltaForCreate("TAKEN", 800_000, true)).toBe(800_000);
    expect(balanceDeltaForCreate("DEBT", 800_000, true)).toBe(800_000);
  });

  it("counts a card purchase as debt and leaves a cash expense at zero delta", () => {
    expect(balanceDeltaForCreate("EXPENSE", 300_000, true)).toBe(300_000);
    expect(balanceDeltaForCreate("EXPENSE", 200_000, false)).toBe(0);
  });

  it("reduces debt only when a payment is linked", () => {
    expect(balanceDeltaForCreate("DEBT_PAID", 300_000, true)).toBe(-300_000);
    expect(balanceDeltaForCreate("DEBT_PAID", 300_000, false)).toBe(0);
  });

  it("keeps a card purchase in expenses and the later bill payment out of expenses", () => {
    const april = monthBounds("2026-04");
    const records = [
      { type: "EXPENSE" as const, amount: 300_000, date: parseCivilDate("2026-04-05") },
      { type: "DEBT_PAID" as const, amount: 300_000, date: parseCivilDate("2026-04-20") },
      { type: "TAKEN" as const, amount: 800_000, date: parseCivilDate("2026-04-02") },
    ];
    expect(sumByType(records, "EXPENSE", april.start, april.end)).toBe(300_000);
    expect(sumByType(records, "DEBT_PAID", april.start, april.end)).toBe(300_000);
    expect(sumByType(records, "TAKEN", april.start, april.end)).toBe(800_000);

    const cardEvents = [
      { debtId: "card", category: "OTHER" as const, date: parseCivilDate("2026-04-05"), deltaPaise: 300_000 },
      { debtId: "card", category: "OTHER" as const, date: parseCivilDate("2026-04-20"), deltaPaise: -300_000 },
      { debtId: "friend", category: "OTHER" as const, date: parseCivilDate("2026-04-02"), deltaPaise: balanceDeltaForCreate("TAKEN", 800_000, true) },
    ];
    const [aprilPoint] = monthlyDebtSeries(cardEvents, ["2026-04"]);
    expect(aprilPoint.totalDebt).toBe(800_000);
    expect(outstandingAt(cardEvents, monthBounds("2026-05").start, (event) => event.debtId === "card")).toBe(0);
  });

  it("ignores an unlinked payment in both debt series", () => {
    const taken = { debtId: "friend", category: "OTHER" as const, date: parseCivilDate("2026-05-01"), deltaPaise: 200_000 };
    const series = monthlyDebtSeries([taken], ["2026-05"]);
    expect(series[0].totalDebt).toBe(200_000);
    expect(series[0].debtExcludingLoanAndGold).toBe(200_000);
  });
});

describe("repayment guards", () => {
  it("rejects a payment above outstanding and allows paying the balance off", () => {
    expect(() => assertCanPay(101, 100)).toThrow(/exceeds outstanding/);
    expect(() => assertCanPay(100, 100)).not.toThrow();
    expect(deriveStatus(0, 1)).toBe("PAID");
    expect(deriveStatus(0, 0)).toBe("PAID");
    expect(deriveStatus(50, 1)).toBe("PARTIALLY_PAID");
    expect(deriveStatus(50, 0)).toBe("ACTIVE");
  });
});
