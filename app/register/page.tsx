import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <Suspense fallback={<main className="auth-screen"><p className="muted">Loading…</p></main>}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
