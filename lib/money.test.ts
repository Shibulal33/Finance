import { describe, expect, it } from "vitest";
import { formatInr, parsePercentToBasisPoints, parseRupeesToPaise } from "@/lib/money";

describe("paise parsing", () => {
  it("parses decimal rupees without binary floating point", () => {
    expect(parseRupeesToPaise("10.10")).toBe(1010);
    expect(parseRupeesToPaise("0.01")).toBe(1);
    expect(parseRupeesToPaise("1999.99")).toBe(199999);
    expect(parseRupeesToPaise("2099.99")).toBe(209999);
    expect(parseRupeesToPaise("100000")).toBe(10_000_000);
  });

  it("rejects extra precision, empty input, and zero", () => {
    expect(() => parseRupeesToPaise("1.001")).toThrow(/2 decimal/);
    expect(() => parseRupeesToPaise("1.1.1")).toThrow(/2 decimal/);
    expect(() => parseRupeesToPaise("")).toThrow(/Amount/);
    expect(() => parseRupeesToPaise("0")).toThrow(/greater than zero/);
    expect(() => parseRupeesToPaise("0.00")).toThrow(/greater than zero/);
  });

  it("formats paise in Indian rupees", () => {
    expect(formatInr(199999)).toBe("₹1,999.99");
    expect(formatInr(1010)).toBe("₹10.10");
    expect(formatInr(10_000_000)).toBe("₹1,00,000.00");
    expect(formatInr(-50)).toBe("-₹0.50");
  });

  it("stores interest as basis points", () => {
    expect(parsePercentToBasisPoints("12.5")).toBe(1250);
    expect(parsePercentToBasisPoints("")).toBeNull();
    expect(() => parsePercentToBasisPoints("12.555")).toThrow(/interest/i);
  });
});
