import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import type { Profile } from './profile'
import type { ProfileFields } from './ProfileInputs'
import { saveSection, validationMessage, type EditableSection } from './save-section'

const profileKey = (userId?: string) => ['profile', userId]
const publicProfilesKey = ['users']

/** @param options.once Load on mount only, so a background refetch cannot disturb an open form. */
export function useProfile({ once = false } = {}) {
  const { api, user } = useSession()

  return useQuery({
    queryKey: profileKey(user?.id),
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/profile', { signal })
      if (!data) throw new ApiError(response.status, 'Could not load your profile.')

      return data
    },
    enabled: Boolean(user),
    refetchOnMount: 'always',
    refetchOnWindowFocus: !once,
    refetchOnReconnect: !once,
  })
}

/** What everyone can see. Works without signing in. */
export function usePublicProfile(username: string) {
  const { api } = useSession()

  return useQuery({
    // Usernames ignore case, so /users/Ada and /users/ada share one entry.
    queryKey: [...publicProfilesKey, username.toLowerCase()],
    queryFn: async ({ signal }) => {
      const { data, response } = await api.GET('/api/users/{username}', {
        params: { path: { username } },
        signal,
      })
      if (!data) throw new ApiError(response.status, 'Could not load this profile.')

      return data
    },
  })
}

export function useSaveSection(section: EditableSection) {
  const { api, user, reloadUser } = useSession()
  const queries = useQueryClient()

  return useMutation({
    // Fail at once when offline. The default would leave the form waiting for a connection.
    networkMode: 'always',
    mutationFn: async (values: ProfileFields) => {
      const { data, error, response } = await saveSection(api, section, values)
      if (!data) {
        throw new ApiError(
          response.status,
          validationMessage(error) ?? 'Could not save your changes. Please try again.',
        )
      }

      return data
    },
    onSuccess: async (saved) => {
      queries.setQueryData<Profile>(
        profileKey(user?.id),
        (current) => current && { ...current, ...saved },
      )

      // The public page shows the same data.
      void queries.invalidateQueries({ queryKey: publicProfilesKey })

      // Saving can complete an onboarding step. The save itself worked, so a failed
      // reload is not an error to show; the next session refresh catches up.
      await reloadUser().catch(() => undefined)
    },
  })
}
