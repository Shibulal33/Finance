import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-screen"><p className="muted">Loading…</p></main>}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
