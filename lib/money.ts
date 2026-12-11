import { fieldError } from "@/lib/errors";

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;
const MAX_PAISE = 100_000_000_000_00;

export function parseRupeesToPaise(input: string, field = "amount"): number {
  const trimmed = input.trim();
  if (!trimmed) {
    throw fieldError(field, "Amount is required");
  }
  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw fieldError(field, "Enter an amount with up to 2 decimal places");
  }

  const [rupeesText, fractionText = ""] = trimmed.split(".");
  const rupees = BigInt(rupeesText);
  const paisePart = BigInt(fractionText.padEnd(2, "0"));
  const total = rupees * BigInt(100) + paisePart;

  if (total <= BigInt(0)) {
    throw fieldError(field, "Amount must be greater than zero");
  }
  if (total > BigInt(MAX_PAISE)) {
    throw fieldError(field, "Amount is too large");
  }

  return Number(total);
}

export function parsePercentToBasisPoints(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw fieldError("interestRate", "Enter an interest rate with up to 2 decimal places");
  }

  const [wholeText, fractionText = ""] = trimmed.split(".");
  const basisPoints = BigInt(wholeText) * BigInt(100) + BigInt(fractionText.padEnd(2, "0"));
  if (basisPoints > BigInt(100000)) {
    throw fieldError("interestRate", "Interest rate cannot exceed 1000%");
  }
  return Number(basisPoints);
}

export function formatBasisPoints(basisPoints: number | null | undefined): string {
  if (basisPoints == null) return "";
  const whole = Math.floor(basisPoints / 100);
  const fraction = String(basisPoints % 100).padStart(2, "0");
  return fraction === "00" ? String(whole) : `${whole}.${fraction}`;
}

export function formatPaiseInput(paise: number): string {
  const negative = paise < 0;
  const absolute = Math.abs(paise);
  const rupees = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, "0");
  return `${negative ? "-" : ""}${rupees}.${fraction}`;
}

export function formatInr(paise: number): string {
  const negative = paise < 0;
  const absolute = Math.abs(paise);
  const rupees = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, "0");
  const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(rupees);
  return `${negative ? "-" : ""}₹${grouped}.${fraction}`;
}

export function formatCompactInr(paise: number): string {
  const negative = paise < 0;
  const rupees = Math.abs(paise) / 100;
  const sign = negative ? "-" : "";
  if (rupees >= 10_000_000) return `${sign}₹${trimNumber(rupees / 10_000_000)}Cr`;
  if (rupees >= 100_000) return `${sign}₹${trimNumber(rupees / 100_000)}L`;
  if (rupees >= 1_000) return `${sign}₹${trimNumber(rupees / 1_000)}k`;
  return formatInr(paise);
}

function trimNumber(value: number): string {
  const fixed = value >= 10 ? value.toFixed(0) : value.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
}
