import { NextResponse } from "next/server";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { createDebtPaid } from "@/services/transactionService";

export async function POST(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const transaction = await createDebtPaid(userId, await readJson(request));
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
