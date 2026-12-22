import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useWorkFields } from '@/features/work-fields/queries'
import { conflictOf, errorMessage, fieldMessages } from '@/shared/api/problem'
import { ConflictNotice } from '@/shared/components/ConflictNotice'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { rebase, showSaveError } from '@/shared/lib/form-errors'
import { cn } from '@/shared/lib/utils'
import {
  projectSchema,
  toFields,
  type Project,
  type ProjectFields,
  type ProjectInput,
} from './project'
import { DescriptionEditor } from './DescriptionEditor'
import { ProjectActions } from './ProjectActions'
import { ProjectDescription } from './ProjectDescription'
import { useLatestProject, useSaveProject } from './queries'
import { WorkFieldPicker } from './WorkFieldPicker'

const card = 'min-w-0 space-y-6 rounded-3xl border bg-card p-5 shadow-sm sm:p-8 lg:p-6 xl:p-8'

/** Creates a draft, or edits `saved` when it is given. */
export function ProjectForm({ saved }: { saved?: Project }) {
  // The version this text is based on. A newer one must never slip in unnoticed, because saving
  // with its rowVersion would silently overwrite someone else's changes.
  const [project, setProject] = useState(saved)
  const [isStale, setIsStale] = useState(false)
  const [preview, setPreview] = useState(false)

  const navigate = useNavigate()
  const workFields = useWorkFields()
  const save = useSaveProject()
  const latest = useLatestProject()

  const form = useForm<ProjectFields, unknown, ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: toFields(saved),
  })
  const { errors, isDirty } = form.formState
  const previewBlocks = form.getValues('fullDescription').filter((block) => block.text.trim())

  function submit(input: ProjectInput) {
    save.mutate(
      { input, current: project },
      {
        onSuccess: (result) => {
          if (!project) {
            toast.success('Draft created')
            navigate('/admin/projects/' + result.id + '/edit', { replace: true })
            return
          }

          // Show the values as stored, e.g. trimmed, and make them the new starting point.
          setProject(result)
          form.reset(toFields(result))
          toast.success('Project saved')
        },
        onError: (error) => void handleSaveError(error),
      },
    )
  }

  async function handleSaveError(error: unknown) {
    setPreview(false)

    const conflict = conflictOf(error)
    if (conflict === 'stale') {
      setIsStale(true)
      return
    }

    if (conflict !== 'work-field' && !fieldMessages(error).workFieldIds) {
      showSaveError(form, error, 'project')
      return
    }

    // A chosen work field was deleted. Drop it here too, or it would stay selected but invisible.
    const { data } = await workFields.refetch()
    if (data) {
      const available = form
        .getValues('workFieldIds')
        .filter((id) => data.some((field) => field.id === id))
      form.setValue('workFieldIds', available, { shouldDirty: true })
    }
    form.setError('workFieldIds', {
      message: 'A chosen work field no longer exists. Check your selection and save again.',
    })
  }

  function loadLatest(keepText: boolean) {
    latest.mutate(project!.id, {
      onSuccess: (current) => {
        setProject(current)
        setIsStale(false)

        if (keepText) rebase(form, toFields(current))
        else form.reset(toFields(current))
      },
    })
  }

  const isDraft = project?.deactivatedAt !== null

  return (
    <form
      aria-label={project ? 'Edit project' : 'New project'}
      noValidate
      onSubmit={form.handleSubmit(submit, ({ fullDescription }) => {
        if (fullDescription) setPreview(false)
      })}
    >
      <fieldset
        className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8"
        disabled={save.isPending}
        aria-busy={save.isPending}
      >
        <div className="min-w-0 space-y-6 lg:space-y-8">
          <div className={card}>
            <Field label="Name" hint="3–150 characters." error={errors.name?.message}>
              {(control) => <Input {...control} {...form.register('name')} />}
            </Field>
            <Field
              label="Short description"
              hint="10–300 characters. Shown on the project card."
              error={errors.shortDescription?.message}
            >
              {(control) => <Textarea {...control} {...form.register('shortDescription')} />}
            </Field>
          </div>

          <section aria-labelledby="description-heading" className={card}>
            <div className="flex flex-wrap items-center gap-4">
              <div className="mr-auto space-y-1">
                <h2 id="description-heading" className="text-xl font-extrabold tracking-tight">
                  Project description
                </h2>
                <p className="text-sm text-muted-foreground">
                  Build it from blocks, up to 20,000 characters in total.
                </p>
              </div>
              <div role="group" aria-label="Description view" className="flex gap-2">
                {[false, true].map((mode) => (
                  <Button
                    key={String(mode)}
                    type="button"
                    variant={preview === mode ? 'outline' : 'ghost'}
                    aria-pressed={preview === mode}
                    onClick={() => setPreview(mode)}
                  >
                    {mode ? 'Preview' : 'Write'}
                  </Button>
                ))}
              </div>
            </div>
            {preview && (
              <div
                role="region"
                aria-label="Description preview"
                className="min-h-96 rounded-2xl border bg-background p-5 sm:p-8"
              >
                {previewBlocks.length > 0 ? (
                  <ProjectDescription blocks={previewBlocks} />
                ) : (
                  <p className="text-muted-foreground">Nothing to preview yet.</p>
                )}
              </div>
            )}
            {/* Hidden rather than removed, so undo history and scroll position survive a preview. */}
            <div hidden={preview}>
              <DescriptionEditor form={form} />
            </div>
          </section>
        </div>

        {/* Stays in view next to a long description. */}
        <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-5 lg:-m-1 lg:max-h-[calc(100dvh-2.5rem)] lg:overflow-y-auto lg:p-1">
          <div className={card}>
            <Field
              label="Tags"
              hint="Optional. Separate with commas: up to 20 tags of 50 characters."
              error={errors.tags?.message}
            >
              {(control) => (
                <Input placeholder="React, PostgreSQL" {...control} {...form.register('tags')} />
              )}
            </Field>
            <WorkFieldPicker
              control={form.control}
              workFields={workFields.data}
              failed={workFields.isError}
              onRetry={() => void workFields.refetch()}
            />
          </div>

          {/* Last on a phone, where it ends the form, but on top of the sidebar. */}
          <section aria-labelledby="status-heading" className={cn(card, 'lg:order-first')}>
            <div className="space-y-1">
              <h2 id="status-heading" className="text-xl font-extrabold tracking-tight">
                {isDraft ? 'Draft' : 'Published'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isDraft ? 'Only admins can see this project.' : 'Everyone can see this project.'}
                {project && isDraft && isDirty && ' Save your changes before publishing.'}
              </p>
            </div>

            {errors.root && <p role="alert">{errors.root.message}</p>}
            {isStale && project && (
              <ConflictNotice
                noun="project"
                hasEdits={isDirty}
                pending={latest.isPending}
                error={latest.error ? errorMessage(latest.error) : undefined}
                onKeep={() => loadLatest(true)}
                onDiscard={() => loadLatest(false)}
              >
                <Link
                  to={'/projects/' + project.id}
                  target="_blank"
                  className="inline-block font-bold underline"
                >
                  See the latest version in a new tab
                </Link>
              </ConflictNotice>
            )}

            <div className="space-y-3">
              <Button type="submit" className="w-full" disabled={isStale || (project && !isDirty)}>
                {save.isPending ? 'Saving…' : project ? 'Save' : 'Create draft'}
              </Button>
              {project && (
                <ProjectActions
                  project={project}
                  hasEdits={isDirty}
                  disabled={isStale || save.isPending}
                  onChange={setProject}
                  onStale={() => setIsStale(true)}
                />
              )}
              {isDirty && !save.isPending && (
                <p className="text-center text-sm text-muted-foreground">Unsaved changes</p>
              )}
            </div>
          </section>
        </div>
      </fieldset>
    </form>
  )
}
