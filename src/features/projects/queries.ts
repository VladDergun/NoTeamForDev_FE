import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import { recordError } from '@/shared/api/problem'
import type { paths } from '@/shared/api/schema'
import type { Project, ProjectInput } from './project'

type Filters = NonNullable<paths['/api/projects']['get']['parameters']['query']>

export function useProjects(filters: Filters) {
  const { api, user } = useSession()

  return useQuery({
    queryKey: ['projects', user?.role ?? 'public', filters],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/projects', {
        params: { query: filters },
        signal,
      })

      if (!data) throw new ApiError(response.status, 'Could not load projects.')

      return data
    },
  })
}

/** @param options.once Load on mount only, so a background refetch cannot disturb an open form. */
export function useProject(id: string, { once = false } = {}) {
  const { api, user } = useSession()

  return useQuery({
    queryKey: ['projects', user?.role ?? 'public', 'detail', id],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/projects/{id}', {
        params: { path: { id } },
        signal,
      })

      if (!data) throw new ApiError(response.status, 'Could not load project.')

      return data
    },
    refetchOnMount: once ? 'always' : true,
    refetchOnWindowFocus: !once,
    refetchOnReconnect: !once,
  })
}

/** Reads a project on demand, after a form found out that its own copy is outdated. */
export function useLatestProject() {
  const { api } = useSession()

  return useMutation({
    networkMode: 'always',
    mutationFn: async (id: string) => {
      const { data, error, response } = await api.GET('/api/projects/{id}', {
        params: { path: { id } },
      })
      if (!data) throw recordError(response.status, error, 'load', 'project')

      return data
    },
  })
}

/** Creates a draft, or updates `current` if nobody else has changed it since it was read. */
export function useSaveProject() {
  const { api } = useSession()
  const markStale = useMarkProjectsStale()

  return useMutation({
    // Fail at once when offline. The default would leave the form waiting for a connection.
    networkMode: 'always',
    mutationFn: async ({ input, current }: { input: ProjectInput; current?: Project }) => {
      const { data, error, response } = current
        ? await api.PUT('/api/projects/{id}', {
            params: { path: { id: current.id } },
            body: { ...input, rowVersion: current.rowVersion },
          })
        : await api.POST('/api/projects', { body: input })
      if (!data) throw recordError(response.status, error, 'save', 'project')

      return data
    },
    onSuccess: markStale,
  })
}

/** Publishes or unpublishes a project. */
export function useSetProjectActive() {
  const { api } = useSession()
  const markStale = useMarkProjectsStale()

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ project, active }: { project: Project; active: boolean }) => {
      const path = active ? '/api/projects/activate/{id}' : '/api/projects/deactivate/{id}'
      const { data, error, response } = await api.PATCH(path, {
        params: { path: { id: project.id }, query: { rowVersion: project.rowVersion } },
      })
      if (!data)
        throw recordError(response.status, error, active ? 'publish' : 'unpublish', 'project')

      return data
    },
    onSuccess: markStale,
  })
}

export function useDeleteProject() {
  const { api } = useSession()
  const markStale = useMarkProjectsStale()

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ id, rowVersion }: Project) => {
      const { error, response } = await api.DELETE('/api/projects/{id}', {
        params: { path: { id }, query: { rowVersion } },
      })
      if (!response.ok) throw recordError(response.status, error, 'delete', 'project')
    },
    onSuccess: markStale,
  })
}

function useMarkProjectsStale() {
  const queries = useQueryClient()

  // Lists and project pages reload when they are next opened. Reloading now would only refetch
  // the project behind the open form, which already has the result of the write.
  return () => queries.invalidateQueries({ queryKey: ['projects'], refetchType: 'none' })
}
