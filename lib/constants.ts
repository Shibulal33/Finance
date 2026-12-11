export const DEBT_CATEGORIES = ["LOAN", "GOLD", "EMI", "OTHER"] as const;
export const EXPENSE_CATEGORIES = [
  "FOOD",
  "TRAVEL",
  "SHOPPING",
  "RENT",
  "BILLS",
  "HEALTH",
  "ENTERTAINMENT",
  "OTHER",
] as const;
export const PAYMENT_METHODS = ["CASH", "UPI", "BANK", "CREDIT_CARD", "OTHER"] as const;
export const TAKEN_SOURCES = ["FRIEND", "FAMILY", "BANK", "FINANCIAL_INSTITUTION", "OTHER"] as const;
export const PAYMENT_CATEGORIES = ["EMI", "CREDIT_CARD", "LOAN", "GOLD", "FRIEND", "OTHER"] as const;
export const TRANSACTION_TYPES = ["DEBT", "EXPENSE", "TAKEN", "DEBT_PAID"] as const;
export const DEBT_STATUSES = ["ACTIVE", "PARTIALLY_PAID", "PAID"] as const;

export type DebtCategory = (typeof DEBT_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export type TakenSource = (typeof TAKEN_SOURCES)[number];
export type PaymentCategory = (typeof PAYMENT_CATEGORIES)[number];
export type TransactionType = (typeof TRANSACTION_TYPES)[number];
export type DebtStatus = (typeof DEBT_STATUSES)[number];

export const DEBT_CATEGORY_LABELS: Record<DebtCategory, string> = {
  LOAN: "Loan",
  GOLD: "Gold",
  EMI: "EMI",
  OTHER: "Other",
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  FOOD: "Food",
  TRAVEL: "Travel",
  SHOPPING: "Shopping",
  RENT: "Rent",
  BILLS: "Bills",
  HEALTH: "Health",
  ENTERTAINMENT: "Entertainment",
  OTHER: "Other",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK: "Bank",
  CREDIT_CARD: "Credit Card",
  OTHER: "Other",
};

export const TAKEN_SOURCE_LABELS: Record<TakenSource, string> = {
  FRIEND: "Friend",
  FAMILY: "Family",
  BANK: "Bank",
  FINANCIAL_INSTITUTION: "Financial Institution",
  OTHER: "Other",
};

export const PAYMENT_CATEGORY_LABELS: Record<PaymentCategory, string> = {
  EMI: "EMI",
  CREDIT_CARD: "Credit card bill",
  LOAN: "Loan",
  GOLD: "Gold loan",
  FRIEND: "Friend",
  OTHER: "Other",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  DEBT: "Debt",
  EXPENSE: "Expense",
  TAKEN: "Taken",
  DEBT_PAID: "Debt Paid",
};

export const DEBT_STATUS_LABELS: Record<DebtStatus, string> = {
  ACTIVE: "Active",
  PARTIALLY_PAID: "Partially Paid",
  PAID: "Paid",
};

const debtCategorySet = new Set<string>(DEBT_CATEGORIES);
const expenseCategorySet = new Set<string>(EXPENSE_CATEGORIES);
const paymentMethodSet = new Set<string>(PAYMENT_METHODS);
const statusSet = new Set<string>(DEBT_STATUSES);
const transactionTypeSet = new Set<string>(TRANSACTION_TYPES);

export function isDebtCategory(value: string): value is DebtCategory {
  return debtCategorySet.has(value);
}

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return expenseCategorySet.has(value);
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return paymentMethodSet.has(value);
}

export function isDebtStatus(value: string): value is DebtStatus {
  return statusSet.has(value);
}

export function isTransactionType(value: string): value is TransactionType {
  return transactionTypeSet.has(value);
}

export function excludesLoanAndGold(category: DebtCategory): boolean {
  return category !== "LOAN" && category !== "GOLD";
}
