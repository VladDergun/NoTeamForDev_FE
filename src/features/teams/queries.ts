import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import { refusal } from '@/shared/api/problem'
import type { Team, TeamFields } from './team'

type Api = ReturnType<typeof useSession>['api']
type Result<Data> = Promise<{ data?: Data; error?: unknown; response: Response }>

const lobbiesKey = ['teams', 'lobby']
const teamKey = (id: string) => ['teams', 'detail', id]

export const lobbyPageSize = 12

/** The teams on a project. Places fill up while people look, so this reloads whenever it is opened. */
export function useLobby(projectId: string, page: number) {
  const { api } = useSession()

  return useQuery({
    queryKey: [...lobbiesKey, projectId, page],
    queryFn: async ({ signal }) => {
      const { data, error, response } = await api.GET('/api/projects/{projectId}/teams', {
        params: { path: { projectId }, query: { Page: page, PageSize: lobbyPageSize } },
        signal,
      })
      if (!data) throw refusal(response.status, error, 'Could not load the teams.')

      return data
    },
    staleTime: 0,
  })
}

export function useTeam(id: string) {
  const { api } = useSession()

  return useQuery({
    queryKey: teamKey(id),
    queryFn: ({ signal }) => fetchTeam(api, id, signal),
    staleTime: 0,
  })
}

/** Reads a team on demand, after a form found out that its own copy is outdated. */
export function useLatestTeam() {
  const { api } = useSession()

  return useMutation({ networkMode: 'always', mutationFn: (id: string) => fetchTeam(api, id) })
}

async function fetchTeam(api: Api, id: string, signal?: AbortSignal) {
  const { data, error, response } = await api.GET('/api/teams/{id}', {
    params: { path: { id } },
    signal,
  })
  if (!data) throw refusal(response.status, error, 'Could not load the team.')

  return data
}

/** Creates a team on a project, or updates `current` if nobody else has changed it since it was read. */
export function useSaveTeam(projectId: string) {
  return useTeamChange('save the team', (api, { input, current }: SaveTeam) =>
    current
      ? api.PUT('/api/teams/{id}', {
          params: { path: { id: current.id } },
          body: { ...input, rowVersion: current.rowVersion },
        })
      : api.POST('/api/projects/{projectId}/teams', {
          params: { path: { projectId } },
          body: input,
        }),
  )
}

type SaveTeam = { input: TeamFields; current?: Team }

export function useJoinTeam() {
  return useTeamChange('join the team', (api, id: string) =>
    api.POST('/api/teams/{id}/members', { params: { path: { id } } }),
  )
}

/** The changes a leader makes to the people and roles of one team. */
export function useManageTeam(id: string) {
  return {
    assignRole: useTeamChange(
      'change the role',
      (api, { userId, roleId }: { userId: string; roleId: string | null }) =>
        api.PUT('/api/teams/{id}/members/{userId}/role', {
          params: { path: { id, userId } },
          body: { roleId },
        }),
    ),
    handOver: useTeamChange('change the leader', (api, userId: string) =>
      api.PUT('/api/teams/{id}/leader', { params: { path: { id } }, body: { userId } }),
    ),
    removeMember: useTeamChange('remove this person', (api, userId: string) =>
      api.DELETE('/api/teams/{id}/members/{userId}', { params: { path: { id, userId } } }),
    ),
    saveRole: useTeamChange(
      'save the role',
      (api, { roleId, name }: { roleId?: string; name: string }) =>
        roleId
          ? api.PUT('/api/teams/{id}/roles/{roleId}', {
              params: { path: { id, roleId } },
              body: { name },
            })
          : api.POST('/api/teams/{id}/roles', { params: { path: { id } }, body: { name } }),
    ),
    deleteRole: useTeamChange('delete the role', (api, roleId: string) =>
      api.DELETE('/api/teams/{id}/roles/{roleId}', { params: { path: { id, roleId } } }),
    ),
  }
}

/** A request that answers with the changed team. */
function useTeamChange<Input>(action: string, send: (api: Api, input: Input) => Result<Team>) {
  const { api } = useSession()
  const queries = useQueryClient()

  return useMutation({
    // Fail at once when offline. The default would leave the page waiting for a connection.
    networkMode: 'always',
    mutationFn: async (input: Input) => {
      const { data, error, response } = await send(api, input)
      if (!data) throw refusal(response.status, error, `Could not ${action}. Please try again.`)

      return data
    },
    onSuccess: async (team) => {
      // A reload that started before this change must not put the old team back.
      await queries.cancelQueries({ queryKey: teamKey(team.id) })
      queries.setQueryData(teamKey(team.id), team)
      void queries.invalidateQueries({ queryKey: lobbiesKey })
    },
    // A refusal usually means that the page is outdated, e.g. someone took the last place.
    onError: () => void queries.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function useLeaveTeam() {
  const { api } = useSession()

  return useTeamExit(async ({ id }) => {
    const { error, response } = await api.DELETE('/api/teams/{id}/members/me', {
      params: { path: { id } },
    })
    if (!response.ok) throw refusal(response.status, error, 'Could not leave the team.')
  })
}

export function useDeleteTeam() {
  const { api } = useSession()

  return useTeamExit(async ({ id, rowVersion }) => {
    const { error, response } = await api.DELETE('/api/teams/{id}', {
      params: { path: { id }, query: { rowVersion } },
    })
    if (!response.ok) throw refusal(response.status, error, 'Could not delete the team.')
  })
}

function useTeamExit(mutationFn: (team: Team) => Promise<void>) {
  const queries = useQueryClient()

  return useMutation({
    networkMode: 'always',
    mutationFn,
    // The caller leaves the team page, so reload only what is opened next.
    onSuccess: () => queries.invalidateQueries({ queryKey: ['teams'], refetchType: 'none' }),
    onError: () => void queries.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404
}
