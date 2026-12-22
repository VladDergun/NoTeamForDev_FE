import type { createSession, CurrentUser } from '@/shared/api/client'
import type { ProfileFields } from './ProfileInputs'

type Api = ReturnType<typeof createSession>['api']

/** Each part of the profile is saved on its own, and onboarding has one step per part. */
export type ProfileSection = Exclude<CurrentUser['onboardingStep'], 'Completed'>

/** The username is chosen once, during onboarding, and cannot be changed afterwards. */
export type EditableSection = Exclude<ProfileSection, 'Username'>

export function saveSection(api: Api, section: ProfileSection, values: ProfileFields) {
  switch (section) {
    case 'Username':
      return api.PUT('/api/profile/username', { body: { username: values.username.trim() } })
    case 'GeneralInfo': {
      const { firstName, middleName, lastName, currentOccupation, currentCompany, bio } = values
      return api.PUT('/api/profile/general-info', {
        body: { firstName, middleName, lastName, currentOccupation, currentCompany, bio },
      })
    }
    case 'SocialProfiles': {
      const socialProfiles = values.socialProfiles.filter(
        (link) => link.name.trim() || link.url.trim(),
      )
      return api.PUT('/api/profile/social-profiles', { body: { socialProfiles } })
    }
  }
}

export function validationMessage(error: unknown) {
  if (
    !error ||
    typeof error !== 'object' ||
    !('errors' in error) ||
    !error.errors ||
    typeof error.errors !== 'object'
  ) {
    return null
  }

  const messages = Object.values(error.errors).flat()
  return messages.find((message): message is string => typeof message === 'string')
}
