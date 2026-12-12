import { useId, type ReactNode } from "react";

interface Props {
  label: string;
  error?: string;
  children: (id: string) => ReactNode;
}

export default function Field({ label, error, children }: Props) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
