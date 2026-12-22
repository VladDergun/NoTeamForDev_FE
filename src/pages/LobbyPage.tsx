import { useState } from 'react'
import { ArrowLeft, Plus, Users } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { useProject } from '@/features/projects/queries'
import { isNotFound, lobbyPageSize, useJoinTeam, useLobby } from '@/features/teams/queries'
import { availability, type TeamListItem } from '@/features/teams/team'
import { TeamForm } from '@/features/teams/TeamForm'
import { TeamStatus } from '@/features/teams/TeamStatus'
import { errorMessage } from '@/shared/api/problem'
import { Pagination } from '@/shared/components/Pagination'
import { Button } from '@/shared/components/ui/button'

/** The teams on a project, where people create a team or join one. */
export function LobbyPage() {
  const projectId = useParams().id!
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)

  const project = useProject(projectId)
  const { data, error, refetch } = useLobby(projectId, page)
  const [isCreating, setIsCreating] = useState(false)

  return (
    <div className="space-y-6">
      <Link
        to={'/projects/' + projectId}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary"
      >
        <ArrowLeft size={16} />
        Back to project
      </Link>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight">Find a team</h1>
          {project.data && (
            <p className="text-muted-foreground wrap-anywhere">
              Teams working on {project.data.name}
            </p>
          )}
        </div>
        {data && !data.myTeam && !isCreating && (
          <Button onClick={() => setIsCreating(true)}>
            <Plus />
            Create team
          </Button>
        )}
      </div>

      {data?.myTeam && (
        <section
          aria-label="Your team"
          className="flex flex-wrap items-center gap-4 rounded-3xl bg-primary/10 p-6 sm:px-8"
        >
          <div className="mr-auto min-w-0 space-y-1 wrap-anywhere">
            <p className="text-sm font-bold text-primary">Your team</p>
            <p className="text-xl font-extrabold">{data.myTeam.name}</p>
          </div>
          <Button asChild>
            <Link to={'/teams/' + data.myTeam.id}>Open team</Link>
          </Button>
        </section>
      )}

      {isCreating && (
        <section className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold tracking-tight">New team</h2>
          <TeamForm
            projectId={projectId}
            onSaved={(team) => {
              toast.success('Team created. You are its leader.')
              navigate('/teams/' + team.id)
            }}
            onCancel={() => setIsCreating(false)}
          />
        </section>
      )}

      {data ? (
        data.items.length > 0 ? (
          <>
            <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {data.items.map((team) => (
                <TeamCard key={team.id} team={team} myTeamId={data.myTeam?.id} />
              ))}
            </ul>
            <Pagination
              page={page}
              pageSize={lobbyPageSize}
              totalCount={Number(data.totalCount)}
              onChange={(next) => setParams(next > 1 ? { page: String(next) } : {})}
            />
          </>
        ) : (
          <div className="space-y-2 rounded-2xl border border-dashed py-16 text-center">
            <Users aria-hidden className="mx-auto text-primary" size={36} />
            <h2 className="font-bold">{page > 1 ? 'No teams on this page' : 'No teams yet'}</h2>
            {page === 1 && <p className="text-muted-foreground">Create the first one.</p>}
          </div>
        )
      ) : error ? (
        <div role="alert" className="space-y-4">
          <p>{errorMessage(error)}</p>
          {!isNotFound(error) && <Button onClick={() => void refetch()}>Try again</Button>}
        </div>
      ) : (
        <p role="status">Loading teams…</p>
      )}
    </div>
  )
}

function TeamCard({ team, myTeamId }: { team: TeamListItem; myTeamId?: string }) {
  const navigate = useNavigate()
  const join = useJoinTeam()
  const memberCount = Number(team.memberCount)

  async function joinTeam() {
    try {
      await join.mutateAsync(team.id)
    } catch (error) {
      // The reloaded card may already say why, e.g. "Full", but only the server knows for sure.
      toast.error(errorMessage(error))
      return
    }

    toast.success('You joined ' + team.name)
    navigate('/teams/' + team.id)
  }

  return (
    <li className="relative flex flex-col gap-4 rounded-2xl border bg-card p-6 wrap-anywhere transition-colors hover:border-primary">
      <div className="space-y-1">
        <h2 className="text-xl font-extrabold">
          {/* The link covers the whole card, so Join has to sit above it. */}
          <Link to={'/teams/' + team.id} className="after:absolute after:inset-0">
            {team.name}
          </Link>
        </h2>
        <p className="text-sm text-muted-foreground">Led by {team.leaderUsername}</p>
      </div>
      <p className="mb-auto line-clamp-4 leading-relaxed text-muted-foreground">
        {team.description}
      </p>
      <TeamStatus memberCount={memberCount} team={team} />
      {team.id === myTeamId ? (
        <p className="text-sm font-bold text-primary">You’re in this team</p>
      ) : (
        !myTeamId &&
        availability(memberCount, team) === 'open' && (
          <Button
            variant="outline"
            className="relative z-10 self-start"
            aria-label={'Join ' + team.name}
            disabled={join.isPending}
            onClick={() => void joinTeam()}
          >
            {join.isPending ? 'Joining…' : 'Join'}
          </Button>
        )
      )}
    </li>
  )
}
