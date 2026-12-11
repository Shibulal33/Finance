import { NextResponse } from "next/server";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { createDebtPaid } from "@/services/transactionService";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    const body = await readJson(request);
    const payload = body && typeof body === "object" ? { ...body, debtId: id } : { debtId: id };
    const transaction = await createDebtPaid(userId, payload);
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
