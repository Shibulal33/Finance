import { NextResponse } from "next/server";
import { debtListQuery } from "@/lib/query";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { createDebt, listDebts } from "@/services/debtService";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const query = debtListQuery(new URL(request.url).searchParams);
    return NextResponse.json(await listDebts(userId, query));
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const debt = await createDebt(userId, await readJson(request));
    return NextResponse.json({ debt }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
