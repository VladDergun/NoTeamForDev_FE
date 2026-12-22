import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import { recordError } from '@/shared/api/problem'
import type { WorkField, WorkFieldFields } from './work-field'

const workFieldsKey = ['work-fields']

/** @param options.once Load on mount only, so a background refetch cannot disturb an open form. */
export function useWorkFields({ once = false } = {}) {
  const { api } = useSession()

  return useQuery({
    queryKey: workFieldsKey,
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/work-fields', { signal })
      if (!data) throw new ApiError(response.status, 'Could not load work fields.')

      return data
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: once ? false : 'always',
    refetchOnReconnect: !once,
  })
}

/** Reads a work field on demand, after a form found out that its own copy is outdated. */
export function useLatestWorkField() {
  const { api } = useSession()

  return useMutation({
    networkMode: 'always',
    mutationFn: async (id: string) => {
      const { data, error, response } = await api.GET('/api/work-fields/{id}', {
        params: { path: { id } },
      })
      if (!data) throw recordError(response.status, error, 'load', 'work field')

      return data
    },
  })
}

/** Creates a work field, or updates `current` if nobody else has changed it since it was read. */
export function useSaveWorkField() {
  const { api } = useSession()
  const reload = useReloadWorkFields()

  return useMutation({
    // Fail at once when offline. The default would leave the form waiting for a connection.
    networkMode: 'always',
    mutationFn: async ({ input, current }: { input: WorkFieldFields; current?: WorkField }) => {
      const { data, error, response } = current
        ? await api.PUT('/api/work-fields/{id}', {
            params: { path: { id: current.id } },
            body: { ...input, rowVersion: current.rowVersion },
          })
        : await api.POST('/api/work-fields', { body: input })
      if (!data) throw recordError(response.status, error, 'save', 'work field')

      return data
    },
    onSuccess: reload,
  })
}

export function useDeleteWorkField() {
  const { api } = useSession()
  const reload = useReloadWorkFields()

  return useMutation({
    networkMode: 'always',
    mutationFn: async ({ id, rowVersion }: WorkField) => {
      const { error, response } = await api.DELETE('/api/work-fields/{id}', {
        params: { path: { id }, query: { rowVersion } },
      })
      if (!response.ok) throw recordError(response.status, error, 'delete', 'work field')
    },
    // A failure can mean that the list is outdated, so reload it either way.
    onSettled: reload,
  })
}

function useReloadWorkFields() {
  const queries = useQueryClient()

  return () => {
    // Projects show the names of their work fields.
    void queries.invalidateQueries({ queryKey: ['projects'] })

    // Wait for the list, so it is up to date by the time the form or dialog closes.
    return queries.invalidateQueries({ queryKey: workFieldsKey })
  }
}
