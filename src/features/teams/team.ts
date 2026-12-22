import { z } from 'zod'
import type { components } from '@/shared/api/schema'

export type Team = components['schemas']['TeamResponseDto']
export type TeamMember = components['schemas']['TeamMemberResponseDto']
export type TeamRole = components['schemas']['TeamRoleResponseDto']
export type TeamListItem = components['schemas']['TeamListItemResponseDto']

const size = 'Enter a whole number from 2 to 20.'

/** Rules for a team. They match TeamInputValidator on the server, which checks them again. */
export const teamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters.')
    .max(60, 'Use at most 60 characters.'),
  description: z
    .string()
    .trim()
    .min(10, 'Use at least 10 characters.')
    .max(500, 'Use at most 500 characters.'),
  maxMembers: z.number(size).int(size).min(2, size).max(20, size),
  isOpen: z.boolean(),
})

export type TeamFields = z.infer<typeof teamSchema>

/** Form values for a saved team, or the defaults for a new one. */
export function toFields(team?: Team): TeamFields {
  return {
    name: team?.name ?? '',
    description: team?.description ?? '',
    maxMembers: Number(team?.maxMembers ?? 5),
    isOpen: team?.isOpen ?? true,
  }
}

/** Whether another person could join now, and if not, why. */
export function availability(memberCount: number, team: Pick<Team, 'maxMembers' | 'isOpen'>) {
  if (memberCount >= Number(team.maxMembers)) return 'full'
  return team.isOpen ? 'open' : 'closed'
}
