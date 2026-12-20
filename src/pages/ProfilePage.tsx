import { ArrowRight, CircleCheck, UserRound } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { useSession } from '@/app/session'
import { Progress } from '@/features/onboarding/Progress'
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
  if (!user) return null
  const complete = user.onboardingStep === 'Completed'

  return (
    <section className="mx-auto mt-3 max-w-xl overflow-hidden rounded-3xl border bg-card shadow-sm sm:mt-10">
      <div className="flex items-center gap-4 bg-primary/5 p-6 sm:p-8">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-2xl font-extrabold text-primary-foreground">
          {user.username ? user.username[0].toUpperCase() : <UserRound />}
        </div>
        <div className="min-w-0">
          <h1 className="break-all text-2xl font-extrabold tracking-tight">
            {user.username ? '@' + user.username : 'Your profile'}
          </h1>
          <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <div className="space-y-7 p-6 sm:p-8">
        <Progress step={user.onboardingStep} />
        {complete ? (
          <div className="flex items-center gap-2 text-sm font-bold text-primary">
            <CircleCheck size={20} />
            Onboarding complete
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Your progress is saved after each step. Continue whenever you’re ready.
            </p>
            <Button asChild>
              <Link to="/onboarding">
                Continue onboarding
                <ArrowRight />
              </Link>
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
