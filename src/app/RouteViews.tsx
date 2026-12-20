import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { lazy, Suspense } from 'react'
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

export function Login() {
  const { user } = useSession()
  const { state } = useLocation()

  if (!user) {
    return (
      <Suspense fallback={<p>Loading…</p>}>
        <LoginForm verified={state?.verified === true} />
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
  if (state?.from === '/admin/projects' && user.role === 'admin') {
    return <Navigate replace to="/admin/projects" />
  }

  const fromRegistration = state?.verified || state?.from === '/welcome'
  if (fromRegistration && user.onboardingStep !== 'Completed') {
    return <Navigate replace to="/welcome" />
  }

  if (state?.from === '/onboarding') return <Navigate replace to="/onboarding" />

  const destination = state?.from === '/profile' ? '/profile' : '/projects'
  return <Navigate replace to={destination} />
}
