import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Button } from './button'

/** A modal question. Render it only while it is open. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  destructive = false,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  title: string
  children: ReactNode
  confirmLabel: string
  destructive?: boolean
  pending: boolean
  error?: string
  onConfirm: () => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()

    // Closing before removal returns the focus to the button that opened the dialog.
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={id + 'title'}
      aria-describedby={id + 'text'}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-3xl border bg-card p-6 sm:p-10 text-foreground shadow-xl backdrop:bg-black/50"
      onCancel={(event) => {
        if (pending) event.preventDefault()
      }}
      onClose={(event) => {
        // Strict Mode closes and reopens the dialog on mount. Only report a dialog that stayed closed.
        if (!event.currentTarget.open) onClose()
      }}
    >
      <h2 id={id + 'title'} className="text-2xl font-extrabold tracking-tight wrap-anywhere">
        {title}
      </h2>
      <div id={id + 'text'} className="mt-4 text-base leading-relaxed text-muted-foreground">
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-4">
          {error}
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={destructive ? 'destructive' : 'default'}
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
