import { NextResponse } from "next/server";
import { handleError, readJson } from "@/lib/http";
import { loginUser } from "@/services/authService";

export async function POST(request: Request) {
  try {
    const user = await loginUser(await readJson(request));
    return NextResponse.json({ user });
  } catch (error) {
    return handleError(error);
  }
}
