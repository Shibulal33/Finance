import Link from "next/link";

export function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 ? <Link href={hrefFor(page - 1)}>Previous</Link> : <span className="muted">Previous</span>}
      <span>Page {page} of {totalPages}</span>
      {page < totalPages ? <Link href={hrefFor(page + 1)}>Next</Link> : <span className="muted">Next</span>}
    </nav>
  );
}

export function pageHref(path: string, params: Record<string, string | undefined>, page: number) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
