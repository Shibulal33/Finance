import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { cookieFromRequest, SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";
import { AppError } from "@/lib/errors";

export async function requireApiUser(request: Request): Promise<string> {
  const token = cookieFromRequest(request, SESSION_COOKIE);
  const userId = token ? await verifySessionToken(token) : null;
  if (!userId) {
    throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
  }
  return userId;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("Invalid JSON body", 400, "BAD_JSON");
  }
}

export function handleError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code, fields: error.fields ?? {} },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      if (!fields[key]) fields[key] = issue.message;
    }
    return NextResponse.json(
      { error: "Check the highlighted fields", code: "VALIDATION", fields },
      { status: 400 },
    );
  }

  console.error(error);
  return NextResponse.json({ error: "Something went wrong", code: "INTERNAL" }, { status: 500 });
}
