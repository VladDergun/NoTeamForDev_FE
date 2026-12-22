import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { lazy, Suspense } from 'react'
import { Button } from '@/shared/components/ui/button'
import { useSession } from './session'

const LoginForm = lazy(async () => ({
  default: (await import('@/features/auth/LoginForm')).LoginForm,
}))

export function Guard({ admin = false }: { admin?: boolean }) {
  const { user } = useSession()
  const location = useLocation()

  if (!user) return <Navigate replace to="/login" state={{ from: location.pathname }} />
  if (admin && user.role !== 'admin') return <Navigate replace to="/projects" />

  return <Outlet />
}

/** Teams need a finished profile setup. Says so instead of sending the user away without a reason. */
export function OnboardedOnly() {
  const { user } = useSession()
  if (user?.onboardingStep === 'Completed') return <Outlet />

  return (
    <section className="account-card">
      <h1>Finish your profile setup first</h1>
      <p className="text-muted-foreground">
        Other people see your username when you create or join a team. Only the username is
        required; you can skip the other steps.
      </p>
      <Button className="w-full" asChild>
        <Link to="/onboarding">Continue setup</Link>
      </Button>
    </section>
  )
}

function loginNotice(state: { verified?: boolean; passwordReset?: boolean } | null) {
  if (state?.verified) {
    return 'Email verified. Your registration is complete. Sign in to get started.'
  }
  if (state?.passwordReset) return 'Password changed. Sign in with your new password.'
}

export function Login() {
  const { user } = useSession()
  const { state } = useLocation()

  if (!user) {
    return (
      <Suspense fallback={<p>Loading…</p>}>
        <LoginForm notice={loginNotice(state)} />
        <p className="mt-5 text-center text-sm">
          New to NoTeamForDev?{' '}
          <Link to="/register" className="font-bold text-primary">
            Create an account
          </Link>
        </p>
      </Suspense>
    )
  }

  // Only resume known internal routes that this account can access.
  if (state?.from?.startsWith('/admin') && user.role === 'admin') {
    return <Navigate replace to={state.from} />
  }

  if (/^\/(teams\/|projects\/[^/]+\/teams)/.test(state?.from ?? '')) {
    return <Navigate replace to={state.from} />
  }

  const fromRegistration = state?.verified || state?.from === '/welcome'
  if (fromRegistration && user.onboardingStep !== 'Completed') {
    return <Navigate replace to="/welcome" />
  }

  if (state?.from === '/onboarding') return <Navigate replace to="/onboarding" />

  const fromProfile = state?.from === '/profile' || state?.from === '/profile/edit'
  return <Navigate replace to={fromProfile ? state.from : '/projects'} />
}
