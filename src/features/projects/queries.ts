import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import type { paths } from '@/shared/api/schema'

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

export function useProject(id: string) {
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
  })
}
