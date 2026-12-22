import { Link } from 'react-router'
import { toast } from 'sonner'
import { errorMessage } from '@/shared/api/problem'
import { ConfirmButton } from '@/shared/components/ConfirmButton'
import { useManageTeam } from './queries'
import type { Team, TeamMember } from './team'

export function MemberList({
  team,
  userId,
  canManage,
}: {
  team: Team
  userId: string
  canManage: boolean
}) {
  return (
    <ul className="divide-y">
      {team.members.map((member) => (
        <li key={member.userId} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
          <p className="min-w-40 flex-1 wrap-anywhere">
            <Link to={'/users/' + member.username} className="font-bold hover:underline">
              {member.username}
            </Link>
            {member.userId === userId && <span className="text-muted-foreground"> (you)</span>}
          </p>
          {member.isLeader ? (
            <p className="rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary">
              Team leader
            </p>
          ) : canManage ? (
            <MemberControls team={team} member={member} />
          ) : (
            <p className="text-sm text-muted-foreground">
              {team.roles.find((role) => role.id === member.roleId)?.name ?? 'No role yet'}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

function MemberControls({ team, member }: { team: Team; member: TeamMember }) {
  const { assignRole, handOver, removeMember } = useManageTeam(team.id)
  const { userId, username } = member

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={'Role of ' + username}
        className="h-11 w-48 max-w-full rounded-xl border bg-background px-3 text-sm disabled:opacity-50"
        // Show the choice while it is being saved. It falls back to the saved role if that fails.
        value={(assignRole.isPending ? assignRole.variables.roleId : member.roleId) ?? ''}
        disabled={assignRole.isPending || team.roles.length === 0}
        onChange={(event) =>
          assignRole.mutate(
            { userId, roleId: event.target.value || null },
            { onError: (error) => toast.error(errorMessage(error)) },
          )
        }
      >
        <option value="">No role yet</option>
        {team.roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>
      <ConfirmButton
        variant="ghost"
        aria-label={`Make ${username} the leader`}
        title={`Make ${username} the leader?`}
        message="They will manage the team instead of you. You stay in the team as a member, and only they can make you the leader again."
        confirmLabel="Make leader"
        onConfirm={async () => {
          await handOver.mutateAsync(userId)
          toast.success(username + ' is now the leader')
        }}
      >
        Make leader
      </ConfirmButton>
      <ConfirmButton
        variant="ghost"
        destructive
        aria-label={'Remove ' + username}
        title={`Remove ${username} from the team?`}
        message="Their place becomes free. They can join again while the team is open."
        confirmLabel="Remove"
        onConfirm={async () => {
          await removeMember.mutateAsync(userId)
          toast.success(username + ' was removed')
        }}
      >
        Remove
      </ConfirmButton>
    </div>
  )
}
