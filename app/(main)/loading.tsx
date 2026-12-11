export default function Loading() {
  return (
    <div className="skeleton-grid" aria-busy="true" aria-live="polite">
      <div className="skeleton-card" />
      <div className="card-grid three">
        <div className="skeleton-card" />
        <div className="skeleton-card" />
        <div className="skeleton-card" />
      </div>
    </div>
  );
}
