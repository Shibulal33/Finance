import { NextResponse } from "next/server";
import { expenseListQuery } from "@/lib/query";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { createExpense, listExpenses } from "@/services/expenseService";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const query = expenseListQuery(new URL(request.url).searchParams);
    return NextResponse.json(await listExpenses(userId, query));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const expense = await createExpense(userId, await readJson(request));
    return NextResponse.json({ expense }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
