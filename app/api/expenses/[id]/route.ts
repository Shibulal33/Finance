import { NextResponse } from "next/server";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { deleteExpense, updateExpense } from "@/services/expenseService";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    return NextResponse.json({ expense: await updateExpense(userId, id, await readJson(request)) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const userId = await requireApiUser(request);
    const { id } = await context.params;
    await deleteExpense(userId, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
