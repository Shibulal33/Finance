import { z } from "zod";
import {
  DEBT_CATEGORIES,
  EXPENSE_CATEGORIES,
  PAYMENT_CATEGORIES,
  PAYMENT_METHODS,
  TAKEN_SOURCES,
} from "@/lib/constants";

const amountSchema = z.string().trim().min(1, "Amount is required").max(16, "Amount is too long");
const dateSchema = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date");
const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

export const debtCreateSchema = z.object({
  amount: amountSchema,
  category: z.enum(DEBT_CATEGORIES),
  description: optionalText(500),
  date: dateSchema,
});

export const debtUpdateSchema = z.object({
  amount: amountSchema,
  category: z.enum(DEBT_CATEGORIES),
  description: optionalText(500),
  date: dateSchema,
  source: optionalText(120),
  dueDate: z.union([dateSchema, z.literal(""), z.null()]).optional(),
  interestRate: z.union([z.string().trim().max(10), z.literal(""), z.null()]).optional(),
});

export const takenSchema = z.object({
  amount: amountSchema,
  description: optionalText(500),
  source: z.enum(TAKEN_SOURCES),
  date: dateSchema,
  dueDate: z.union([dateSchema, z.literal(""), z.null()]).optional(),
  interestRate: z.union([z.string().trim().max(10), z.literal(""), z.null()]).optional(),
  category: z.enum(DEBT_CATEGORIES).optional().default("OTHER"),
});

export const expenseSchema = z.object({
  amount: amountSchema,
  category: z.enum(EXPENSE_CATEGORIES),
  description: optionalText(500),
  paymentMethod: z.enum(PAYMENT_METHODS),
  date: dateSchema,
  debtId: z.string().trim().optional().default(""),
  createCardDebt: z.boolean().optional().default(false),
  cardName: optionalText(120),
});

export const debtPaidSchema = z.object({
  amount: amountSchema,
  debtId: z.string().trim().optional().default(""),
  category: z.enum(PAYMENT_CATEGORIES),
  source: optionalText(120),
  description: optionalText(500),
  paymentMethod: z.enum(PAYMENT_METHODS),
  date: dateSchema,
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name is too long"),
  email: z.string().trim().email("Enter a valid email").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required").max(72),
});
