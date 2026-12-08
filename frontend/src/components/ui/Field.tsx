import { clsx } from "clsx";
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { Label } from "./Label";

type FieldProps = {
  /** Id shared by the label and the control. Required: it is how the label binds. */
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  /** A message turns the control invalid and is announced when it appears. */
  error?: ReactNode;
  required?: boolean;
  className?: string;
  /** Exactly one control. Field wires id, aria-invalid and aria-describedby into it. */
  children: ReactElement;
};

/**
 * Label, hint and error for one control. The child gets `id`, `aria-invalid`
 * and `aria-describedby` so a page cannot forget them.
 */
export function Field({ id, label, hint, error, required, className, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id,
        required: required || undefined,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })
    : children;

  return (
    <div className={clsx("field", className)}>
      <Label htmlFor={id}>{label}</Label>
      {control}
      {hint && !error && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
