import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-screen">
      <div className="auth-card">
        <h1>Not found</h1>
        <p className="muted">That page or record is not available.</p>
        <Link className="button" href="/dashboard">Back to dashboard</Link>
      </div>
    </main>
  );
}
