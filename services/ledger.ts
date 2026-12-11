import "server-only";
import mongoose, { type ClientSession, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { deriveStatus } from "@/lib/calculations/status";
import { Debt } from "@/models/Debt";
import { Transaction } from "@/models/Transaction";
import { Repayment } from "@/models/Repayment";

export async function withTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (error) {
    if (isTransactionUnsupported(error)) {
      throw new AppError(
        "MongoDB transactions require a replica set. Use MongoDB Atlas or a local replica set.",
        500,
        "TRANSACTIONS_UNSUPPORTED",
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

function isTransactionUnsupported(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? (error as { code?: number }).code : undefined;
  const message = error instanceof Error ? error.message : "";
  return code === 20 || /replica set|Transaction numbers are only allowed/i.test(message);
}

export function asObjectId(id: string, label = "Record"): Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`${label} not found`, 404, "NOT_FOUND");
  }
  return new mongoose.Types.ObjectId(id);
}

export function userObjectId(userId: string): Types.ObjectId {
  return asObjectId(userId, "User");
}

export async function recomputeDebt(
  debtId: Types.ObjectId,
  userId: Types.ObjectId,
  session: ClientSession,
  negativeMessage = "That change would make outstanding debt negative",
) {
  const debt = await Debt.findOne({ _id: debtId, userId }).session(session);
  if (!debt) throw new AppError("Debt not found", 404, "NOT_FOUND");

  const rows = await Transaction.aggregate<{ total: number }>([
    { $match: { userId, debtId } },
    { $group: { _id: null, total: { $sum: "$balanceDelta" } } },
  ]).session(session);

  const outstanding = rows[0]?.total ?? 0;
  if (typeof outstanding !== "number" || !Number.isInteger(outstanding) || outstanding < 0) {
    throw new AppError(negativeMessage, 400, "NEGATIVE_BALANCE");
  }

  const repaymentCount = await Repayment.countDocuments({ debtId, userId }).session(session);
  debt.outstandingAmount = outstanding;
  debt.status = deriveStatus(outstanding, repaymentCount);
  await debt.save({ session });
  return debt;
}
