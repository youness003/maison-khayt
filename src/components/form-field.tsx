import type { InputHTMLAttributes, ReactNode } from "react";

/** Champ avec libellé visible et erreur reliée, placée juste en dessous. */
export function Field({
  name,
  label,
  error,
  hint,
  children,
  ...input
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  children?: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "children" | "name">) {
  const id = `champ-${name}`;
  const described = [error && `${id}-erreur`, hint && `${id}-aide`].filter(Boolean).join(" ") || undefined;
  const shared = { id, "aria-invalid": error ? (true as const) : undefined, "aria-describedby": described };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
        {label}
      </label>
      {children ? children(shared) : <input {...shared} name={name} className="field" {...input} />}
      {hint && (
        <p id={`${id}-aide`} className="mt-1.5 text-[14px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-erreur`} className="mt-1.5 text-[14px] font-medium text-alert">
          {error}
        </p>
      )}
    </div>
  );
}
