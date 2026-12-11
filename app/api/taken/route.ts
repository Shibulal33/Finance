import { NextResponse } from "next/server";
import { handleError, readJson, requireApiUser } from "@/lib/http";
import { createTaken } from "@/services/debtService";

export async function POST(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const debt = await createTaken(userId, await readJson(request));
    return NextResponse.json({ debt }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
