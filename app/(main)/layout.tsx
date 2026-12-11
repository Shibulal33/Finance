import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

async function UserChip() {
  const user = await getCurrentUser();
  return (
    <>
      <strong>{user.name}</strong>
      <small>{user.email}</small>
    </>
  );
}

function Fallback() {
  return (
    <div className="skeleton-grid">
      <div className="skeleton-card" />
      <div className="skeleton-card" />
      <div className="skeleton-card" />
    </div>
  );
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      user={
        <Suspense fallback={<span className="muted">Loading account…</span>}>
          <UserChip />
        </Suspense>
      }
    >
      <Suspense fallback={<Fallback />}>{children}</Suspense>
    </AppShell>
  );
}
