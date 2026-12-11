import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { handleError, requireApiUser } from "@/lib/http";
import { User } from "@/models/User";

export async function GET(request: Request) {
  try {
    const userId = await requireApiUser(request);
    await connectDB();
    const user = await User.findById(userId).select("name email").lean();
    if (!user) throw new AppError("Unauthorized", 401, "UNAUTHORIZED");
    return NextResponse.json({ id: userId, name: user.name, email: user.email });
  } catch (error) {
    return handleError(error);
  }
}
