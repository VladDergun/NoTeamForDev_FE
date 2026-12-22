import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useDeleteWorkField, useWorkFields } from '@/features/work-fields/queries'
import type { WorkField } from '@/features/work-fields/work-field'
import { WorkFieldForm } from '@/features/work-fields/WorkFieldForm'
import { ApiError } from '@/shared/api/client'
import { conflictOf, errorMessage } from '@/shared/api/problem'
import { Button } from '@/shared/components/ui/button'
import { ConfirmDialog } from '@/shared/components/ui/confirm-dialog'

const newWorkField = 'new'

export function WorkFieldsPage() {
  const { data, error, refetch } = useWorkFields({ once: true })
  // The ID of the open row. Only one form is open at a time, so nothing can reload the list under it.
  const [editing, setEditing] = useState<string | null>(null)

  function cancel() {
    setEditing(null)
    // The form may have found out that the list is outdated.
    void refetch()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-extrabold tracking-tight">Work fields</h1>
        <Button disabled={!data || editing !== null} onClick={() => setEditing(newWorkField)}>
          <Plus />
          New work field
        </Button>
      </div>

      {editing === newWorkField && (
        <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <WorkFieldForm onSaved={() => setEditing(null)} onCancel={cancel} />
        </div>
      )}

      {data ? (
        data.length > 0 ? (
          <ul className="divide-y rounded-3xl border bg-card shadow-sm">
            {data.map((workField) => (
              <li key={workField.id} className="p-5 sm:px-8 sm:py-6">
                {editing === workField.id ? (
                  <WorkFieldForm
                    saved={workField}
                    onSaved={() => setEditing(null)}
                    onCancel={cancel}
                  />
                ) : (
                  <WorkFieldRow
                    workField={workField}
                    disabled={editing !== null}
                    onEdit={() => setEditing(workField.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed py-16 text-center font-bold">
            No work fields yet
          </p>
        )
      ) : error ? (
        <div role="alert" className="space-y-4">
          <p>Could not load work fields.</p>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      ) : (
        <p role="status">Loading work fields…</p>
      )}
    </div>
  )
}

function deleteErrorMessage(error: unknown) {
  switch (conflictOf(error)) {
    case 'work-field':
      return 'At least one project uses this work field. Remove it from those projects first, including drafts.'
    case 'stale':
      return 'This work field was changed elsewhere, so it was not deleted. Check the latest name and try again.'
    default:
      return errorMessage(error)
  }
}

function WorkFieldRow({
  workField,
  disabled,
  onEdit,
}: {
  workField: WorkField
  disabled: boolean
  onEdit: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const remove = useDeleteWorkField()

  async function deleteWorkField() {
    try {
      await remove.mutateAsync(workField)
    } catch (error) {
      // The dialog stays open and shows remove.error, unless its row is gone from the reloaded list.
      if (error instanceof ApiError && error.status === 404) toast.error(error.message)
      return
    }

    // Runs even though the reloaded list no longer has this row. A mutate callback would not.
    setConfirming(false)
    toast.success('Work field deleted')
  }

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      <div className="grid min-w-48 flex-1 gap-1 wrap-anywhere lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-baseline lg:gap-8">
        <h2 className="text-lg font-extrabold">{workField.name}</h2>
        {workField.description && (
          <p className="leading-relaxed text-muted-foreground">{workField.description}</p>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          aria-label={'Edit ' + workField.name}
          disabled={disabled}
          onClick={onEdit}
        >
          <Pencil />
          Edit
        </Button>
        <Button
          variant="ghost"
          aria-label={'Delete ' + workField.name}
          disabled={disabled}
          onClick={() => {
            remove.reset()
            setConfirming(true)
          }}
        >
          <Trash2 />
          Delete
        </Button>
      </div>

      {confirming && (
        <ConfirmDialog
          destructive
          title={`Delete “${workField.name}”?`}
          confirmLabel="Delete"
          pending={remove.isPending}
          error={remove.error ? deleteErrorMessage(remove.error) : undefined}
          onConfirm={() => void deleteWorkField()}
          onClose={() => setConfirming(false)}
        >
          The work field will be removed permanently.
        </ConfirmDialog>
      )}
    </div>
  )
}
