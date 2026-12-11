import { NextResponse } from "next/server";
import { handleError, requireApiUser } from "@/lib/http";
import { getDashboard } from "@/services/dashboardService";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    const month = new URL(request.url).searchParams.get("month") ?? undefined;
    return NextResponse.json(await getDashboard(userId, month));
  } catch (error) {
    return handleError(error);
  }
}
