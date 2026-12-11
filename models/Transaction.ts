import "server-only";
import mongoose, { type InferSchemaType, type Model } from "mongoose";
import { TRANSACTION_TYPES } from "@/lib/constants";

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true, enum: TRANSACTION_TYPES },
    amount: { type: Number, required: true, min: 1 },
    balanceDelta: { type: Number, required: true },
    category: { type: String, default: "" },
    description: { type: String, default: "", maxlength: 500 },
    date: { type: Date, required: true },
    source: { type: String, default: "", maxlength: 120 },
    paymentMethod: { type: String, default: "" },
    debtId: { type: mongoose.Schema.Types.ObjectId, ref: "Debt", default: null },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: true },
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ debtId: 1 });

export type TransactionDocument = InferSchemaType<typeof transactionSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Transaction: Model<TransactionDocument> =
  (mongoose.models.Transaction as Model<TransactionDocument> | undefined) ??
  mongoose.model<TransactionDocument>("Transaction", transactionSchema);
