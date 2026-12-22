import { useId, type ReactNode } from 'react'

type ControlProps = { 'aria-describedby': string; 'aria-invalid': boolean }

/** A labelled control with a hint, replaced by the error when there is one. */
export function Field({
  label,
  hideLabel = false,
  hint,
  error,
  children,
}: {
  label: string
  /** For a label that would repeat a visible title. Screen readers still announce it. */
  hideLabel?: boolean
  hint: string
  error?: string
  children: (control: ControlProps) => ReactNode
}) {
  const messageId = useId()

  return (
    <div className="space-y-2">
      <label className="field">
        <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
        {children({ 'aria-describedby': messageId, 'aria-invalid': Boolean(error) })}
      </label>
      <FieldMessage id={messageId} hint={hint} error={error} />
    </div>
  )
}

export function FieldMessage({ id, hint, error }: { id: string; hint: string; error?: string }) {
  if (error) {
    return (
      <p id={id} role="alert">
        {error}
      </p>
    )
  }

  return (
    <p id={id} className="text-sm text-muted-foreground">
      {hint}
    </p>
  )
}
