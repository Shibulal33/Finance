import type {
  DebtCategory,
  DebtStatus,
  ExpenseCategory,
  PaymentCategory,
  PaymentMethod,
  TakenSource,
  TransactionType,
} from "@/lib/constants";

export type DebtDto = {
  id: string;
  description: string;
  category: DebtCategory;
  originalAmount: number;
  outstandingAmount: number;
  amountPaid: number;
  source: string;
  createdDate: string;
  dueDate: string | null;
  interestRate: number | null;
  status: DebtStatus;
  openingTransactionId: string | null;
};

export type RepaymentDto = {
  id: string;
  debtId: string;
  transactionId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  description: string;
};

export type TransactionDto = {
  id: string;
  type: TransactionType;
  amount: number;
  balanceDelta: number;
  category: string;
  description: string;
  date: string;
  source: string;
  paymentMethod: string;
  debtId: string | null;
  debtDescription: string | null;
  debtCategory: DebtCategory | null;
  referenceId: string | null;
};

export type PageResult<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type DashboardData = {
  month: string;
  monthLabel: string;
  previousMonth: string;
  nextMonth: string;
  totalDebt: number;
  debtExcludingLoanAndGold: number;
  monthlyExpense: number;
  moneyTaken: number;
  debtPaid: number;
  hasBalanceHistory: boolean;
  history: {
    month: string;
    totalDebt: number;
    debtExcludingLoanAndGold: number;
  }[];
};

export type ExpenseReport = {
  total: number;
  byCategory: { category: ExpenseCategory; total: number }[];
  monthly: { month: string; total: number }[];
};

export type DebtDetail = DebtDto & {
  repayments: RepaymentDto[];
};

export type { DebtCategory, DebtStatus, ExpenseCategory, PaymentCategory, PaymentMethod, TakenSource, TransactionType };
