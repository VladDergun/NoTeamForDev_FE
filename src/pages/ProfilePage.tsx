import { ArrowRight, CircleCheck, Eye, Pencil } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { useSession } from '@/app/session'
import { Progress } from '@/features/onboarding/Progress'
import { ProfileDetails, ProfileHeader } from '@/features/profile/ProfileDetails'
import { hasDetails } from '@/features/profile/profile'
import { useProfile } from '@/features/profile/queries'
import type { ProfileSection } from '@/features/profile/save-section'
import { Button } from '@/shared/components/ui/button'

export function Welcome() {
  const { user } = useSession()
  if (!user || user.onboardingStep === 'Completed') return <Navigate replace to="/profile" />

  return (
    <section className="account-card">
      <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
        <CircleCheck size={16} />
        Email verified
      </span>
      <h1>Welcome to NoTeamForDev</h1>
      <p className="text-muted-foreground">
        Choose a username to get started. General info and social links are optional. You can also
        explore projects now and pick up setup from your profile later.
      </p>
      <Button className="w-full" asChild>
        <Link to="/onboarding">
          Set up my profile
          <ArrowRight />
        </Link>
      </Button>
      <Button className="w-full" variant="outline" asChild>
        <Link to="/projects">Skip onboarding for now</Link>
      </Button>
    </section>
  )
}

export function ProfilePage() {
  const { user } = useSession()
  const { data: profile, error, isPending, refetch } = useProfile()
  if (!user) return null

  return (
    <article className="overflow-hidden rounded-3xl border bg-card shadow-sm">
      {isPending ? (
        <p role="status" className="p-6 sm:p-10">
          Loading your profile…
        </p>
      ) : error ? (
        <div role="alert" className="space-y-4 p-6 sm:p-10">
          <p>Could not load your profile.</p>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      ) : (
        <>
          <ProfileHeader profile={profile}>
            <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
            <p className="text-sm text-muted-foreground">Only you can see your email</p>
          </ProfileHeader>
          <div className="space-y-10 p-6 sm:p-10">
            {user.onboardingStep !== 'Completed' && (
              <ContinueOnboarding step={user.onboardingStep} />
            )}
            {profile.username && (
              <>
                {hasDetails(profile) ? (
                  <ProfileDetails profile={profile} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Your profile is empty. Add a bio, your work or links to tell others about
                    yourself.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild>
                    <Link to="/profile/edit">
                      <Pencil />
                      Edit profile
                    </Link>
                  </Button>
                  <Button variant="ghost" asChild>
                    <Link to={'/users/' + profile.username}>
                      <Eye />
                      View public profile
                    </Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </article>
  )
}

function ContinueOnboarding({ step }: { step: ProfileSection }) {
  return (
    <section className="space-y-5">
      <Progress step={step} />
      <p className="text-sm text-muted-foreground">
        Your progress is saved after each step. Continue whenever you’re ready.
      </p>
      <Button asChild>
        <Link to="/onboarding">
          Continue onboarding
          <ArrowRight />
        </Link>
      </Button>
    </section>
  )
}
