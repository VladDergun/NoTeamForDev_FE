import { Pencil } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { useSession } from '@/app/session'
import { hasDetails } from '@/features/profile/profile'
import { ProfileDetails, ProfileHeader } from '@/features/profile/ProfileDetails'
import { usePublicProfile } from '@/features/profile/queries'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'

/** A profile as everyone else sees it, including its owner. */
export function UserPage() {
  const { username } = useParams()
  const { user } = useSession()
  const { data: profile, error, isPending, refetch } = usePublicProfile(username!)
  const notFound = error instanceof ApiError && error.status === 404

  return (
    <article className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      {isPending ? (
        <p role="status" className="p-6 sm:p-10">
          Loading profile…
        </p>
      ) : error ? (
        <div role="alert" className="space-y-4 p-6 sm:p-10">
          <p>{notFound ? 'Profile not found.' : 'Could not load this profile.'}</p>
          {!notFound && <Button onClick={() => void refetch()}>Retry</Button>}
        </div>
      ) : (
        <>
          <ProfileHeader profile={profile} />
          <div className="space-y-10 p-6 sm:p-10">
            {hasDetails(profile) ? (
              <ProfileDetails profile={profile} />
            ) : (
              <p className="text-sm text-muted-foreground">
                @{profile.username} hasn’t added any details yet.
              </p>
            )}
            {user?.username === profile.username && (
              <Button variant="outline" asChild>
                <Link to="/profile/edit">
                  <Pencil />
                  Edit profile
                </Link>
              </Button>
            )}
          </div>
        </>
      )}
    </article>
  )
}
