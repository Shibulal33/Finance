import "server-only";
import type { Types } from "mongoose";
import { formatCivilDate } from "@/lib/dates";
import type { DebtCategory, DebtStatus } from "@/lib/constants";
import type { DebtDto, RepaymentDto, TransactionDto } from "@/types";

type IdLike = { toString(): string };

export type DebtSource = {
  _id: IdLike;
  description?: string | null;
  category: DebtCategory;
  originalAmount: number;
  outstandingAmount: number;
  source?: string | null;
  createdDate: Date;
  dueDate?: Date | null;
  interestRate?: number | null;
  status: DebtStatus;
  openingTransactionId?: IdLike | null;
};

export function mapDebt(debt: DebtSource, amountPaid = 0): DebtDto {
  return {
    id: debt._id.toString(),
    description: debt.description ?? "",
    category: debt.category,
    originalAmount: debt.originalAmount,
    outstandingAmount: debt.outstandingAmount,
    amountPaid,
    source: debt.source ?? "",
    createdDate: formatCivilDate(debt.createdDate),
    dueDate: debt.dueDate ? formatCivilDate(debt.dueDate) : null,
    interestRate: debt.interestRate ?? null,
    status: debt.status,
    openingTransactionId: debt.openingTransactionId ? debt.openingTransactionId.toString() : null,
  };
}

export function mapRepayment(repayment: {
  _id: IdLike;
  debtId: IdLike;
  transactionId: IdLike;
  amount: number;
  paymentDate: Date;
  paymentMethod?: string | null;
  description?: string | null;
}): RepaymentDto {
  return {
    id: repayment._id.toString(),
    debtId: repayment.debtId.toString(),
    transactionId: repayment.transactionId.toString(),
    amount: repayment.amount,
    paymentDate: formatCivilDate(repayment.paymentDate),
    paymentMethod: repayment.paymentMethod ?? "",
    description: repayment.description ?? "",
  };
}

export function mapTransaction(
  transaction: {
    _id: IdLike;
    type: TransactionDto["type"];
    amount: number;
    balanceDelta: number;
    category?: string | null;
    description?: string | null;
    date: Date;
    source?: string | null;
    paymentMethod?: string | null;
    debtId?: IdLike | null;
    referenceId?: IdLike | null;
  },
  debt?: { description?: string | null; category: DebtCategory } | null,
): TransactionDto {
  return {
    id: transaction._id.toString(),
    type: transaction.type,
    amount: transaction.amount,
    balanceDelta: transaction.balanceDelta,
    category: transaction.category ?? "",
    description: transaction.description ?? "",
    date: formatCivilDate(transaction.date),
    source: transaction.source ?? "",
    paymentMethod: transaction.paymentMethod ?? "",
    debtId: transaction.debtId ? transaction.debtId.toString() : null,
    debtDescription: debt?.description ?? null,
    debtCategory: debt?.category ?? null,
    referenceId: transaction.referenceId ? transaction.referenceId.toString() : null,
  };
}

export function pageResult<T>(items: T[], page: number, limit: number, total: number) {
  return {
    items,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function idString(id: Types.ObjectId | IdLike | null | undefined): string | null {
  return id ? id.toString() : null;
}
