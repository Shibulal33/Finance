import { NextResponse } from "next/server";
import { expenseListQuery } from "@/lib/query";
import { handleError, requireApiUser } from "@/lib/http";
import { getExpenseReport } from "@/services/expenseService";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const query = expenseListQuery(new URL(request.url).searchParams);
    return NextResponse.json(await getExpenseReport(userId, query));
  } catch (error) {
    return handleError(error);
  }
}
