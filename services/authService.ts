import "server-only";
import { connectDB } from "@/lib/mongodb";
import { AppError } from "@/lib/errors";
import { hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema, registerSchema } from "@/lib/validations/schemas";
import { User } from "@/models/User";

export async function registerUser(body: unknown) {
  const input = registerSchema.parse(body);
  await connectDB();
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email }).select("_id").lean();
  if (existing) {
    throw new AppError("An account with this email already exists", 409, "EMAIL_TAKEN", {
      email: "An account with this email already exists",
    });
  }

  const passwordHash = await hashPassword(input.password);
  try {
    const user = await User.create({ name: input.name, email, passwordHash });
    await setSessionCookie(String(user._id));
    return { id: String(user._id), name: user.name, email: user.email };
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new AppError("An account with this email already exists", 409, "EMAIL_TAKEN", {
        email: "An account with this email already exists",
      });
    }
    throw error;
  }
}

export async function loginUser(body: unknown) {
  const input = loginSchema.parse(body);
  await connectDB();
  const user = await User.findOne({ email: input.email.toLowerCase() }).select("name email passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401, "INVALID_LOGIN");
  }

  const matches = await verifyPassword(input.password, user.passwordHash);
  if (!matches) {
    throw new AppError("Invalid email or password", 401, "INVALID_LOGIN");
  }

  await setSessionCookie(String(user._id));
  return { id: String(user._id), name: user.name, email: user.email };
}

function isDuplicateKey(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: number }).code === 11000);
}
