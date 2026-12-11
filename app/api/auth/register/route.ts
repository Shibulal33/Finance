import { NextResponse } from "next/server";
import { handleError, readJson } from "@/lib/http";
import { registerUser } from "@/services/authService";

export async function POST(request: Request) {
  try {
    const user = await registerUser(await readJson(request));
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
