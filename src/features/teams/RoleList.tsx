import { useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { conflictOf, errorMessage, fieldMessages } from '@/shared/api/problem'
import { ConfirmButton } from '@/shared/components/ConfirmButton'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { useManageTeam } from './queries'
import type { Team, TeamRole } from './team'

const maxRoles = 20

/** The roles of a team. A leader can also add, rename and delete them. */
export function RoleList({ team, canManage }: { team: Team; canManage: boolean }) {
  const [renaming, setRenaming] = useState<string | null>(null)

  return (
    <div className="space-y-5">
      {team.roles.length > 0 ? (
        <ul className="divide-y">
          {team.roles.map((role) => (
            <li key={role.id} className="py-2">
              {renaming === role.id ? (
                <RoleForm team={team} role={role} onDone={() => setRenaming(null)} />
              ) : (
                <div className="flex min-h-10 items-center gap-1">
                  <span className="mr-auto wrap-anywhere">{role.name}</span>
                  {canManage && (
                    <RoleActions team={team} role={role} onRename={() => setRenaming(role.id)} />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {canManage
            ? 'Add roles such as “Backend developer”, then assign them to members.'
            : 'The leader hasn’t added any roles yet.'}
        </p>
      )}

      {canManage && team.roles.length < maxRoles && <RoleForm team={team} />}
    </div>
  )
}

function RoleActions({
  team,
  role,
  onRename,
}: {
  team: Team
  role: TeamRole
  onRename: () => void
}) {
  const { deleteRole } = useManageTeam(team.id)

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="size-10 p-0"
        aria-label={'Rename ' + role.name}
        onClick={onRename}
      >
        <Pencil />
      </Button>
      <ConfirmButton
        variant="ghost"
        destructive
        className="size-10 p-0"
        aria-label={'Delete ' + role.name}
        title={`Delete the role “${role.name}”?`}
        message="Members who have it stay in the team without a role."
        confirmLabel="Delete"
        onConfirm={async () => {
          await deleteRole.mutateAsync(role.id)
          toast.success('Role deleted')
        }}
      >
        <Trash2 />
      </ConfirmButton>
    </>
  )
}

/** Adds a role, or renames `role` when it is given. */
function RoleForm({ team, role, onDone }: { team: Team; role?: TeamRole; onDone?: () => void }) {
  const { saveRole } = useManageTeam(team.id)
  const [name, setName] = useState(role?.name ?? '')
  const [error, setError] = useState<string>()

  async function submit(event: FormEvent) {
    event.preventDefault()

    const length = name.trim().length
    if (length < 2 || length > 50) {
      setError('Use 2 to 50 characters.')
      return
    }

    setError(undefined)
    try {
      await saveRole.mutateAsync({ roleId: role?.id, name })
      setName('')
      onDone?.()
    } catch (failure) {
      setError(
        conflictOf(failure) === 'duplicate'
          ? 'This team already has a role with this name.'
          : (fieldMessages(failure).name ?? errorMessage(failure)),
      )
    }
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)}>
      <fieldset className="min-w-0 space-y-3" disabled={saveRole.isPending}>
        <Field label={role ? 'Role name' : 'New role'} hint="2–50 characters." error={error}>
          {(control) => (
            <Input
              autoFocus={Boolean(role)}
              value={name}
              onChange={(event) => setName(event.target.value)}
              {...control}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="outline">
            {role ? (
              'Save name'
            ) : (
              <>
                <Plus />
                Add role
              </>
            )}
          </Button>
          {role && (
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          )}
        </div>
      </fieldset>
    </form>
  )
}
