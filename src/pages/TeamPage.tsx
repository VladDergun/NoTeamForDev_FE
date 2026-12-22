import { useState } from 'react'
import { ArrowLeft, Settings } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useSession } from '@/app/session'
import { MemberList } from '@/features/teams/MemberList'
import {
  isNotFound,
  useDeleteTeam,
  useJoinTeam,
  useLeaveTeam,
  useTeam,
} from '@/features/teams/queries'
import { RoleList } from '@/features/teams/RoleList'
import { availability, type Team } from '@/features/teams/team'
import { TeamForm } from '@/features/teams/TeamForm'
import { TeamStatus } from '@/features/teams/TeamStatus'
import { errorMessage } from '@/shared/api/problem'
import { ConfirmButton } from '@/shared/components/ConfirmButton'
import { Button } from '@/shared/components/ui/button'

const card = 'min-w-0 space-y-4 rounded-3xl border bg-card p-6 shadow-sm sm:p-8'

export function TeamPage() {
  const { data, error, refetch } = useTeam(useParams().id!)

  // A deleted team can still be in the cache, so the error decides first.
  if (isNotFound(error)) {
    return (
      <div role="alert" className="space-y-4">
        <p>{errorMessage(error)}</p>
        <Link to="/projects" className="font-bold text-primary">
          Browse projects
        </Link>
      </div>
    )
  }

  if (data) return <TeamDetails key={data.id} team={data} />

  if (error) {
    return (
      <div role="alert" className="space-y-4">
        <p>{errorMessage(error)}</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    )
  }

  return <p role="status">Loading team…</p>
}

function TeamDetails({ team }: { team: Team }) {
  const userId = useSession().user!.id
  const [isEditing, setIsEditing] = useState(false)

  const me = team.members.find((member) => member.userId === userId)
  const isLeader = me?.isLeader ?? false

  return (
    <article className="space-y-8">
      <Link
        to={`/projects/${team.projectId}/teams`}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary wrap-anywhere"
      >
        <ArrowLeft size={16} className="shrink-0" />
        Teams on {team.projectName}
      </Link>

      <header className="flex flex-wrap items-start gap-6">
        <div className="mr-auto max-w-4xl min-w-0 space-y-4">
          <h1 className="text-4xl font-extrabold tracking-tight wrap-anywhere">{team.name}</h1>
          <TeamStatus memberCount={team.members.length} team={team} />
          <p className="text-lg leading-relaxed whitespace-pre-line text-muted-foreground wrap-anywhere">
            {team.description}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {isLeader ? (
            <>
              <Button variant="outline" disabled={isEditing} onClick={() => setIsEditing(true)}>
                <Settings />
                Settings
              </Button>
              <DeleteTeamButton team={team} />
            </>
          ) : me ? (
            <LeaveTeamButton team={team} />
          ) : (
            <JoinTeamButton team={team} />
          )}
        </div>
      </header>

      {isLeader && isEditing && (
        <section className={card}>
          <h2 className="text-xl font-extrabold tracking-tight">Settings</h2>
          <TeamForm
            projectId={team.projectId}
            saved={team}
            onSaved={() => {
              toast.success('Team saved')
              setIsEditing(false)
            }}
            onCancel={() => setIsEditing(false)}
          />
        </section>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <section aria-labelledby="members-heading" className={card}>
          <h2 id="members-heading" className="text-xl font-extrabold tracking-tight">
            Members
          </h2>
          <MemberList team={team} userId={userId} canManage={isLeader} />
          {isLeader && (
            <p className="text-sm text-muted-foreground">
              To leave the team, make someone else the leader first.
            </p>
          )}
        </section>
        <section aria-labelledby="roles-heading" className={card}>
          <h2 id="roles-heading" className="text-xl font-extrabold tracking-tight">
            Roles
          </h2>
          <RoleList team={team} canManage={isLeader} />
        </section>
      </div>
    </article>
  )
}

function JoinTeamButton({ team }: { team: Team }) {
  const join = useJoinTeam()
  const state = availability(team.members.length, team)

  return (
    <div className="space-y-2">
      <Button
        disabled={state !== 'open' || join.isPending}
        onClick={() =>
          join.mutate(team.id, { onSuccess: () => toast.success('You joined ' + team.name) })
        }
      >
        {join.isPending ? 'Joining…' : 'Join team'}
      </Button>
      {join.error && <p role="alert">{errorMessage(join.error)}</p>}
    </div>
  )
}

function LeaveTeamButton({ team }: { team: Team }) {
  const navigate = useNavigate()
  const leave = useLeaveTeam()

  return (
    <ConfirmButton
      variant="outline"
      destructive
      title={`Leave “${team.name}”?`}
      message="Your place becomes free, and you lose your role. You can join again while the team is open."
      confirmLabel="Leave"
      onConfirm={async () => {
        await leave.mutateAsync(team)
        toast.success('You left ' + team.name)
        navigate(`/projects/${team.projectId}/teams`)
      }}
    >
      Leave team
    </ConfirmButton>
  )
}

function DeleteTeamButton({ team }: { team: Team }) {
  const navigate = useNavigate()
  const remove = useDeleteTeam()

  return (
    <ConfirmButton
      variant="outline"
      destructive
      title={`Delete “${team.name}”?`}
      message="The team, its roles and its member list are removed permanently. Everyone in it can then join another team."
      confirmLabel="Delete"
      onConfirm={async () => {
        await remove.mutateAsync(team)
        toast.success('Team deleted')
        navigate(`/projects/${team.projectId}/teams`)
      }}
    >
      Delete team
    </ConfirmButton>
  )
}
