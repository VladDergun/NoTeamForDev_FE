import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { conflictOf, errorMessage, fieldMessages } from '@/shared/api/problem'

/** Shows a failed save next to the fields it is about, or below the form when it is about none. */
export function showSaveError<Fields extends FieldValues, Output>(
  form: UseFormReturn<Fields, unknown, Output>,
  error: unknown,
  noun: string,
) {
  const messages =
    conflictOf(error) === 'duplicate'
      ? { name: `Another ${noun} already has this name.` }
      : fieldMessages(error)

  const fields = form.getValues()
  for (const [name, message] of Object.entries(messages)) {
    form.setError(name in fields ? (name as Path<Fields>) : 'root', { message })
  }

  if (Object.keys(messages).length === 0) form.setError('root', { message: errorMessage(error) })
}

/** Makes `latest` the saved state while keeping what was typed, so the form shows it as unsaved. */
export function rebase<Fields extends FieldValues, Output>(
  form: UseFormReturn<Fields, unknown, Output>,
  latest: Fields,
) {
  const typed = form.getValues()

  form.reset(latest)
  form.reset(typed, { keepDefaultValues: true })
}
