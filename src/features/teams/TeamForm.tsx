import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { conflictOf, errorMessage } from '@/shared/api/problem'
import { ConflictNotice } from '@/shared/components/ConflictNotice'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { rebase, showSaveError } from '@/shared/lib/form-errors'
import { useLatestTeam, useSaveTeam } from './queries'
import { teamSchema, toFields, type Team, type TeamFields } from './team'

/** Creates a team on a project, or edits the settings of `saved` when it is given. */
export function TeamForm({
  projectId,
  saved,
  onSaved,
  onCancel,
}: {
  projectId: string
  saved?: Team
  onSaved: (team: Team) => void
  onCancel: () => void
}) {
  // The version this text is based on. The page around the form may reload, which must not replace it.
  const [team, setTeam] = useState(saved)
  const [isStale, setIsStale] = useState(false)
  const save = useSaveTeam(projectId)
  const latest = useLatestTeam()

  const form = useForm<TeamFields, unknown, TeamFields>({
    resolver: zodResolver(teamSchema),
    defaultValues: toFields(saved),
  })
  const { errors, isDirty } = form.formState

  async function submit(input: TeamFields) {
    try {
      onSaved(await save.mutateAsync({ input, current: team }))
    } catch (error) {
      if (conflictOf(error) === 'stale') setIsStale(true)
      else showSaveError(form, error, 'team')
    }
  }

  function loadLatest(keepText: boolean) {
    latest.mutate(team!.id, {
      onSuccess: (current) => {
        setTeam(current)
        setIsStale(false)

        if (keepText) rebase(form, toFields(current))
        else form.reset(toFields(current))
      },
    })
  }

  return (
    <form
      aria-label={saved ? 'Team settings' : 'New team'}
      noValidate
      onSubmit={form.handleSubmit(submit)}
    >
      <fieldset className="min-w-0 space-y-6" disabled={save.isPending} aria-busy={save.isPending}>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-6">
            <Field label="Team name" hint="3–60 characters." error={errors.name?.message}>
              {(control) => <Input autoFocus {...control} {...form.register('name')} />}
            </Field>
            <Field
              label="Maximum members"
              hint="From 2 to 20, including the leader."
              error={errors.maxMembers?.message}
            >
              {(control) => (
                <Input
                  type="number"
                  min={2}
                  max={20}
                  {...control}
                  {...form.register('maxMembers', { valueAsNumber: true })}
                />
              )}
            </Field>
          </div>
          <Field
            label="Description"
            hint="10–500 characters. Say what you plan to do and who you are looking for."
            error={errors.description?.message}
          >
            {(control) => (
              <Textarea className="min-h-40" {...control} {...form.register('description')} />
            )}
          </Field>
        </div>

        <label className="flex w-fit items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-primary"
            {...form.register('isOpen')}
          />
          <span>
            <span className="block text-sm font-bold">Open to new members</span>
            <span className="text-sm text-muted-foreground">
              Anyone can join while there are free places.
            </span>
          </span>
        </label>

        {errors.root && <p role="alert">{errors.root.message}</p>}
        {isStale && (
          <ConflictNotice
            noun="team"
            hasEdits={isDirty}
            pending={latest.isPending}
            error={latest.error ? errorMessage(latest.error) : undefined}
            onKeep={() => loadLatest(true)}
            onDiscard={() => loadLatest(false)}
          />
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={isStale || (saved && !isDirty)}>
            {save.isPending ? 'Saving…' : saved ? 'Save' : 'Create team'}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
