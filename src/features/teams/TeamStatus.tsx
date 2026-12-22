import { Users } from 'lucide-react'
import { availability, type Team } from './team'

/** How many places are taken, and whether others can still join. */
export function TeamStatus({
  memberCount,
  team,
}: {
  memberCount: number
  team: Pick<Team, 'maxMembers' | 'isOpen'>
}) {
  const state = availability(memberCount, team)

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
      <Users aria-hidden size={16} className="text-primary" />
      {memberCount} of {team.maxMembers} members
      {state !== 'open' && (
        <span className="rounded-lg bg-muted px-2.5 py-1 text-muted-foreground">
          {state === 'full' ? 'Full' : 'Closed'}
        </span>
      )}
    </p>
  )
}
