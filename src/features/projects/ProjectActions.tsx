import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { conflictOf, errorMessage } from '@/shared/api/problem'
import { Button } from '@/shared/components/ui/button'
import { ConfirmDialog } from '@/shared/components/ui/confirm-dialog'
import type { Project } from './project'
import { useDeleteProject, useSetProjectActive } from './queries'

/** Publish, unpublish and delete. These act on the saved project, never on unsaved text. */
export function ProjectActions({
  project,
  hasEdits,
  disabled,
  onChange,
  onStale,
}: {
  project: Project
  hasEdits: boolean
  disabled: boolean
  onChange: (project: Project) => void
  onStale: () => void
}) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState<'visibility' | 'deletion' | null>(null)
  const setActive = useSetProjectActive()
  const remove = useDeleteProject()
  const isDraft = project.deactivatedAt !== null

  function ask(question: 'visibility' | 'deletion') {
    setActive.reset()
    remove.reset()
    setConfirming(question)
  }

  function onError(error: unknown) {
    if (conflictOf(error) !== 'stale') return

    setConfirming(null)
    onStale()
  }

  function changeVisibility() {
    setActive.mutate(
      { project, active: isDraft },
      {
        onSuccess: (changed) => {
          setConfirming(null)
          onChange(changed)
          toast.success(isDraft ? 'Project published' : 'Project unpublished')
        },
        onError,
      },
    )
  }

  function deleteProject() {
    remove.mutate(project, {
      onSuccess: () => {
        toast.success('Project deleted')
        navigate('/admin/projects')
      },
      onError,
    })
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        type="button"
        variant="outline"
        disabled={disabled || (isDraft && hasEdits)}
        onClick={() => ask('visibility')}
      >
        {isDraft ? 'Publish' : 'Unpublish'}
      </Button>
      <Button
        type="button"
        variant="destructive"
        disabled={disabled}
        onClick={() => ask('deletion')}
      >
        Delete
      </Button>

      {confirming === 'visibility' && (
        <ConfirmDialog
          title={`${isDraft ? 'Publish' : 'Unpublish'} “${project.name}”?`}
          confirmLabel={isDraft ? 'Publish' : 'Unpublish'}
          pending={setActive.isPending}
          error={setActive.error ? errorMessage(setActive.error) : undefined}
          onConfirm={changeVisibility}
          onClose={() => setConfirming(null)}
        >
          {isDraft
            ? 'It will appear in the public project directory.'
            : 'It will become a draft that only admins can see. Its teams are hidden, and come back when you publish it again.'}
        </ConfirmDialog>
      )}
      {confirming === 'deletion' && (
        <ConfirmDialog
          destructive
          title={`Delete “${project.name}”?`}
          confirmLabel="Delete"
          pending={remove.isPending}
          error={remove.error ? errorMessage(remove.error) : undefined}
          onConfirm={deleteProject}
          onClose={() => setConfirming(null)}
        >
          The project will be removed permanently. Its work fields are kept.
        </ConfirmDialog>
      )}
    </div>
  )
}
