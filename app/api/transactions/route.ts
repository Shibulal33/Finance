import { NextResponse } from "next/server";
import { transactionListQuery } from "@/lib/query";
import { handleError, requireApiUser } from "@/lib/http";
import { listTransactions } from "@/services/transactionService";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const query = transactionListQuery(new URL(request.url).searchParams);
    return NextResponse.json(await listTransactions(userId, query));
  } catch (error) {
    return handleError(error);
  }
}
