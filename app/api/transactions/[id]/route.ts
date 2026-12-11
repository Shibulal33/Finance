import { NextResponse } from "next/server";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { deleteTransaction, getTransaction, updateTransaction } from "@/services/transactionService";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    return NextResponse.json({ transaction: await getTransaction(userId, id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    return NextResponse.json({
      transaction: await updateTransaction(userId, id, await readJson(request)),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    await deleteTransaction(userId, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
