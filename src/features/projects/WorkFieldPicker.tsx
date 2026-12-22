import { useId } from 'react'
import { useController, type Control } from 'react-hook-form'
import { Link } from 'react-router'
import type { WorkField } from '@/features/work-fields/work-field'
import { Button } from '@/shared/components/ui/button'
import { FieldMessage } from '@/shared/components/ui/field'
import type { ProjectFields, ProjectInput } from './project'

export function WorkFieldPicker({
  control,
  workFields,
  failed,
  onRetry,
}: {
  control: Control<ProjectFields, unknown, ProjectInput>
  workFields?: WorkField[]
  failed: boolean
  onRetry: () => void
}) {
  const messageId = useId()
  const { field, fieldState } = useController({ control, name: 'workFieldIds' })

  function toggle(id: string, checked: boolean) {
    field.onChange(checked ? [...field.value, id] : field.value.filter((other) => other !== id))
  }

  return (
    <fieldset className="min-w-0 space-y-3" aria-describedby={messageId}>
      <legend className="text-sm font-bold">Work fields</legend>
      {workFields ? (
        <div className="flex flex-wrap gap-2">
          {workFields.map(({ id, name }, index) => (
            <label
              key={id}
              className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm wrap-anywhere has-checked:border-primary"
            >
              <input
                type="checkbox"
                className="accent-primary"
                // Lets a failed submit move the focus here.
                ref={index === 0 ? field.ref : undefined}
                checked={field.value.includes(id)}
                onChange={(event) => toggle(id, event.target.checked)}
                onBlur={field.onBlur}
              />
              {name}
            </label>
          ))}
        </div>
      ) : failed ? (
        <div role="alert" className="flex items-center gap-3">
          Could not load work fields.
          <Button type="button" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      ) : (
        <p role="status" className="text-sm">
          Loading work fields…
        </p>
      )}
      {workFields?.length === 0 && (
        <p className="text-sm">
          There are no work fields yet.{' '}
          {/* A new tab keeps the text typed here. The list reloads on return. */}
          <Link to="/admin/work-fields" target="_blank" className="font-bold text-primary">
            Create one in a new tab
          </Link>
        </p>
      )}
      <FieldMessage id={messageId} hint="Choose at least one." error={fieldState.error?.message} />
    </fieldset>
  )
}
