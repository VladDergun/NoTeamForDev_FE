import type { ReactNode } from 'react'
import { Button } from './ui/button'

/** Shown when a record changed on the server after its form was opened. Nothing typed is lost yet. */
export function ConflictNotice({
  noun,
  hasEdits,
  pending,
  error,
  onKeep,
  onDiscard,
  children,
}: {
  noun: string
  hasEdits: boolean
  pending: boolean
  error?: string
  onKeep: () => void
  onDiscard: () => void
  children?: ReactNode
}) {
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-current p-4">
      <p className="font-bold">This {noun} was changed elsewhere after you opened it.</p>
      <p>
        {hasEdits
          ? 'Nothing was saved, and your text is still here. Keep it to replace the other changes on your next save, or drop it and load the latest version.'
          : 'Nothing was changed. Load the latest version and try again.'}
      </p>
      {children}
      {error && <p>{error}</p>}
      <div className="flex flex-wrap gap-3 text-foreground">
        {hasEdits && (
          <Button type="button" disabled={pending} onClick={onKeep}>
            Keep my text
          </Button>
        )}
        <Button type="button" variant="outline" disabled={pending} onClick={onDiscard}>
          Load latest version
        </Button>
      </div>
    </div>
  )
}
