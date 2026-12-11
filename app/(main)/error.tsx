"use client";

export default function MainError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="error-box">
      <h1>This page could not be loaded</h1>
      <p className="muted">Check your connection and try again. Your balances were not changed.</p>
      <button className="button" type="button" onClick={reset}>Try again</button>
    </div>
  );
}
