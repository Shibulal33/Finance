export function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="field" htmlFor={name}>
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}
