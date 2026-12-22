import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { conflictOf, errorMessage } from '@/shared/api/problem'
import { ConflictNotice } from '@/shared/components/ConflictNotice'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { rebase, showSaveError } from '@/shared/lib/form-errors'
import { useLatestWorkField, useSaveWorkField } from './queries'
import { toFields, workFieldSchema, type WorkField, type WorkFieldFields } from './work-field'

/** Creates a work field, or edits `saved` when it is given. */
export function WorkFieldForm({
  saved,
  onSaved,
  onCancel,
}: {
  saved?: WorkField
  onSaved: () => void
  onCancel: () => void
}) {
  // The version this text is based on, kept apart from the list so a reload cannot replace it.
  const [workField, setWorkField] = useState(saved)
  const [isStale, setIsStale] = useState(false)
  const save = useSaveWorkField()
  const latest = useLatestWorkField()

  const form = useForm<WorkFieldFields, unknown, WorkFieldFields>({
    resolver: zodResolver(workFieldSchema),
    defaultValues: toFields(saved),
  })
  const { errors, isDirty } = form.formState

  function submit(input: WorkFieldFields) {
    save.mutate(
      { input, current: workField },
      {
        onSuccess: () => {
          toast.success(workField ? 'Work field saved' : 'Work field created')
          onSaved()
        },
        onError: (error) => {
          if (conflictOf(error) === 'stale') setIsStale(true)
          else showSaveError(form, error, 'work field')
        },
      },
    )
  }

  function loadLatest(keepText: boolean) {
    latest.mutate(workField!.id, {
      onSuccess: (current) => {
        setWorkField(current)
        setIsStale(false)

        if (keepText) rebase(form, toFields(current))
        else form.reset(toFields(current))
      },
    })
  }

  return (
    <form
      aria-label={saved ? 'Edit ' + saved.name : 'New work field'}
      noValidate
      onSubmit={form.handleSubmit(submit)}
    >
      <fieldset className="min-w-0 space-y-6" disabled={save.isPending} aria-busy={save.isPending}>
        <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
          <Field label="Name" hint="2–100 characters." error={errors.name?.message}>
            {(control) => <Input autoFocus {...control} {...form.register('name')} />}
          </Field>
          <Field
            label="Description"
            hint="Optional. Up to 500 characters."
            error={errors.description?.message}
          >
            {(control) => <Textarea {...control} {...form.register('description')} />}
          </Field>
        </div>

        {errors.root && <p role="alert">{errors.root.message}</p>}
        {isStale && (
          <ConflictNotice
            noun="work field"
            hasEdits={isDirty}
            pending={latest.isPending}
            error={latest.error ? errorMessage(latest.error) : undefined}
            onKeep={() => loadLatest(true)}
            onDiscard={() => loadLatest(false)}
          />
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isStale || (saved && !isDirty)}>
            {save.isPending ? 'Saving…' : saved ? 'Save' : 'Create'}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
