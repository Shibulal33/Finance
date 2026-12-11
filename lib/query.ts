import {
  isDebtCategory,
  isDebtStatus,
  isExpenseCategory,
  isPaymentMethod,
  isTransactionType,
  type DebtCategory,
  type DebtStatus,
  type ExpenseCategory,
  type PaymentMethod,
  type TransactionType,
} from "@/lib/constants";

export type PageQuery = {
  page: number;
  limit: number;
  skip: number;
};

export type DebtListQuery = PageQuery & {
  q: string;
  category?: DebtCategory;
  status?: DebtStatus;
  exclude: DebtCategory[];
  outstandingOnly: boolean;
};

export type ExpenseListQuery = PageQuery & {
  q: string;
  category?: ExpenseCategory;
  paymentMethod?: PaymentMethod;
  month?: string;
  from?: string;
  to?: string;
};

export type TransactionListQuery = PageQuery & {
  q: string;
  type?: TransactionType;
  month?: string;
  from?: string;
  to?: string;
  sort: "newest" | "oldest";
};

function read(params: URLSearchParams, key: string): string {
  return params.get(key)?.trim() ?? "";
}

export function pageQuery(params: URLSearchParams, defaultLimit = 20): PageQuery {
  const page = clampInteger(read(params, "page"), 1, 10_000, 1);
  const limit = clampInteger(read(params, "limit"), 1, 100, defaultLimit);
  return { page, limit, skip: (page - 1) * limit };
}

export function debtListQuery(params: URLSearchParams): DebtListQuery {
  const category = read(params, "category");
  const status = read(params, "status");
  const exclude = read(params, "exclude")
    .split(",")
    .map((item) => item.trim())
    .filter(isDebtCategory);

  return {
    ...pageQuery(params),
    q: read(params, "q").slice(0, 80),
    category: isDebtCategory(category) ? category : undefined,
    status: isDebtStatus(status) ? status : undefined,
    exclude,
    outstandingOnly: read(params, "outstanding") === "1",
  };
}

export function expenseListQuery(params: URLSearchParams): ExpenseListQuery {
  const category = read(params, "category");
  const paymentMethod = read(params, "paymentMethod");
  const month = read(params, "month");
  const from = read(params, "from");
  const to = read(params, "to");
  return {
    ...pageQuery(params),
    q: read(params, "q").slice(0, 80),
    category: isExpenseCategory(category) ? category : undefined,
    paymentMethod: isPaymentMethod(paymentMethod) ? paymentMethod : undefined,
    month: /^\d{4}-\d{2}$/.test(month) ? month : undefined,
    from: /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : undefined,
    to: /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : undefined,
  };
}

export function transactionListQuery(params: URLSearchParams): TransactionListQuery {
  const type = read(params, "type");
  const month = read(params, "month");
  const from = read(params, "from");
  const to = read(params, "to");
  const sort = read(params, "sort") === "oldest" ? "oldest" : "newest";
  return {
    ...pageQuery(params),
    q: read(params, "q").slice(0, 80),
    type: isTransactionType(type) ? type : undefined,
    month: /^\d{4}-\d{2}$/.test(month) ? month : undefined,
    from: /^\d{4}-\d{2}-\d{2}$/.test(from) ? from : undefined,
    to: /^\d{4}-\d{2}-\d{2}$/.test(to) ? to : undefined,
    sort,
  };
}

export function containsPattern(input: string): RegExp | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  return new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}

function clampInteger(value: string, min: number, max: number, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}
