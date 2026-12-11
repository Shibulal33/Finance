import "server-only";
import mongoose, { type InferSchemaType, type Model } from "mongoose";

const repaymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    debtId: { type: mongoose.Schema.Types.ObjectId, ref: "Debt", required: true },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", required: true, unique: true },
    amount: { type: Number, required: true, min: 1 },
    paymentDate: { type: Date, required: true },
    paymentMethod: { type: String, default: "" },
    description: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);

repaymentSchema.index({ userId: 1, debtId: 1, paymentDate: -1 });

export type RepaymentDocument = InferSchemaType<typeof repaymentSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Repayment: Model<RepaymentDocument> =
  (mongoose.models.Repayment as Model<RepaymentDocument> | undefined) ??
  mongoose.model<RepaymentDocument>("Repayment", repaymentSchema);
