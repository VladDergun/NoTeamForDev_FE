import type { components } from '@/shared/api/schema'
import type { ProfileFields } from './ProfileInputs'

export type Profile = components['schemas']['ProfileResponseDto']

export function fullName({ firstName, middleName, lastName }: Profile) {
  return [firstName, middleName, lastName].filter(Boolean).join(' ')
}

/** Whether there is anything to show below the header. */
export function hasDetails({ bio, currentOccupation, currentCompany, socialProfiles }: Profile) {
  return Boolean(bio || currentOccupation || currentCompany || socialProfiles.length)
}

/** Form values for a saved profile. Inputs need empty strings where the API has null. */
export function toFields(profile: Profile): ProfileFields {
  return {
    username: profile.username ?? '',
    bio: profile.bio ?? '',
    firstName: profile.firstName ?? '',
    middleName: profile.middleName ?? '',
    lastName: profile.lastName ?? '',
    currentOccupation: profile.currentOccupation ?? '',
    currentCompany: profile.currentCompany ?? '',
    socialProfiles: profile.socialProfiles,
  }
}
