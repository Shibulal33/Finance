import { describe, expect, it } from "vitest";
import {
  currentMonthKey,
  formatCivilDate,
  monthBounds,
  parseCivilDate,
  shiftMonthKey,
  startOfMonthIst,
  startOfNextMonthIst,
  trailingMonthKeys,
} from "@/lib/dates";

describe("Asia/Kolkata month bounds", () => {
  it("stores a civil date at midnight IST", () => {
    expect(parseCivilDate("2026-01-01").toISOString()).toBe("2025-12-31T18:30:00.000Z");
    expect(formatCivilDate(parseCivilDate("2026-03-15"))).toBe("2026-03-15");
  });

  it("crosses the year boundary", () => {
    expect(startOfMonthIst(2026, 1).toISOString()).toBe("2025-12-31T18:30:00.000Z");
    expect(startOfMonthIst(2026, 12).toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(startOfNextMonthIst(2026, 12).toISOString()).toBe("2026-12-31T18:30:00.000Z");
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
    expect(shiftMonthKey("2026-01", -1)).toBe("2025-12");
  });

  it("uses an exclusive end so the next month is not included", () => {
    const january = monthBounds("2026-01");
    const februaryStart = parseCivilDate("2026-02-01");
    expect(februaryStart.getTime()).toBe(january.end.getTime());
    expect(parseCivilDate("2026-01-31").getTime()).toBeLessThan(january.end.getTime());
  });

  it("builds a trailing window ending on the selected month", () => {
    expect(trailingMonthKeys("2026-03", 3)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(currentMonthKey(parseCivilDate("2026-07-04"))).toBe("2026-07");
  });

  it("rejects impossible dates", () => {
    expect(() => parseCivilDate("2026-02-31")).toThrow(/valid date/i);
  });
});
