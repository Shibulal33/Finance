"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/lib/client-api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const register = mode === "register";

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    setFields({});
    try {
      await sendJson(register ? "/api/auth/register" : "/api/auth/login", "POST", {
        name: String(data.get("name") ?? ""),
        email: String(data.get("email") ?? ""),
        password: String(data.get("password") ?? ""),
      });
      const next = search.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      router.refresh();
    } catch (caught) {
      const problem = caught as Error & { fields?: Record<string, string> };
      setError(problem.message);
      setFields(problem.fields ?? {});
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={onSubmit}>
        <span className="brand-mark">₹</span>
        <div>
          <h1>{register ? "Create your ledger" : "Welcome back"}</h1>
          <p className="muted">{register ? "Track debt, expenses, and repayments for your household." : "Sign in to your personal finance ledger."}</p>
        </div>
        {register ? (
          <label className="field">
            <span>Name</span>
            <input name="name" autoComplete="name" required maxLength={80} />
            {fields.name ? <small className="field-error">{fields.name}</small> : null}
          </label>
        ) : null}
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
          {fields.email ? <small className="field-error">{fields.email}</small> : null}
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : 1} />
          {fields.password ? <small className="field-error">{fields.password}</small> : null}
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button className="button" type="submit" disabled={pending}>{pending ? "Please wait…" : register ? "Create account" : "Log in"}</button>
        {register ? (
          <p className="muted">Already have an account? <Link href="/login">Log in</Link></p>
        ) : (
          <p className="muted">New here? <Link href="/register">Create an account</Link></p>
        )}
      </form>
    </main>
  );
}
