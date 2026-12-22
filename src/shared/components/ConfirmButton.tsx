import { useState, type ComponentProps, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/shared/api/client'
import { errorMessage } from '@/shared/api/problem'
import { Button } from './ui/button'
import { ConfirmDialog } from './ui/confirm-dialog'

/** A button that asks first. The dialog stays open while `onConfirm` runs, and shows why it failed. */
export function ConfirmButton({
  title,
  message,
  confirmLabel,
  destructive,
  onConfirm,
  ...button
}: {
  title: string
  message: ReactNode
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => Promise<void>
} & Omit<ComponentProps<typeof Button>, 'title' | 'onClick'>) {
  const [isOpen, setIsOpen] = useState(false)

  const confirm = useMutation({
    networkMode: 'always',
    mutationFn: onConfirm,
    onSuccess: () => setIsOpen(false),
    onError: (error) => {
      // What this is about is gone, and the reloaded page may no longer have this button.
      if (error instanceof ApiError && error.status === 404) toast.error(error.message)
    },
  })

  return (
    <>
      <Button
        type="button"
        {...button}
        onClick={() => {
          confirm.reset()
          setIsOpen(true)
        }}
      />
      {isOpen && (
        <ConfirmDialog
          title={title}
          confirmLabel={confirmLabel}
          destructive={destructive}
          pending={confirm.isPending}
          error={confirm.error ? errorMessage(confirm.error) : undefined}
          onConfirm={() => confirm.mutate()}
          onClose={() => setIsOpen(false)}
        >
          {message}
        </ConfirmDialog>
      )}
    </>
  )
}
