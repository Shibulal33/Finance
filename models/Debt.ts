import "server-only";
import mongoose, { type InferSchemaType, type Model } from "mongoose";
import { DEBT_CATEGORIES, DEBT_STATUSES } from "@/lib/constants";

const debtSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    description: { type: String, default: "", maxlength: 500 },
    category: { type: String, required: true, enum: DEBT_CATEGORIES },
    originalAmount: { type: Number, required: true, min: 0 },
    outstandingAmount: { type: Number, required: true, min: 0 },
    source: { type: String, default: "", maxlength: 120 },
    createdDate: { type: Date, required: true },
    dueDate: { type: Date, default: null },
    interestRate: { type: Number, default: null },
    status: { type: String, required: true, enum: DEBT_STATUSES, default: "ACTIVE" },
    openingTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", default: null },
  },
  { timestamps: true },
);

debtSchema.index({ userId: 1, status: 1 });
debtSchema.index({ userId: 1, category: 1 });
debtSchema.index({ userId: 1, createdDate: -1 });

export type DebtDocument = InferSchemaType<typeof debtSchema> & { _id: mongoose.Types.ObjectId };

export const Debt: Model<DebtDocument> =
  (mongoose.models.Debt as Model<DebtDocument> | undefined) ?? mongoose.model<DebtDocument>("Debt", debtSchema);
