import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
})

/** @param props.notice Shown above the form, e.g. what the user just finished before signing in. */
export function LoginForm({ notice }: { notice?: string }) {
  const { login } = useSession()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async (values) => {
    try {
      await login(values)
    } catch (error) {
      setError('root', {
        type: error instanceof ApiError && error.status === 403 ? 'unverified' : 'login',
        message: error instanceof ApiError ? error.message : 'Cannot reach the server. Try again.',
      })
    }
  })

  return (
    <form onSubmit={submit} noValidate className="account-card">
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      <label className="block text-sm font-bold">
        Email
        <Input className="mt-2" autoComplete="email" type="email" {...register('email')} />
      </label>
      <label className="block text-sm font-bold">
        Password
        <Input
          className="mt-2"
          autoComplete="current-password"
          type="password"
          {...register('password')}
        />
      </label>
      <Link className="account-link" to="/forgot-password">
        Forgot password?
      </Link>
      {Object.entries(errors).map(([field, error]) => (
        <p key={field} role="alert" className="text-sm text-red-600 dark:text-red-300">
          {error.message}
        </p>
      ))}
      {errors.root?.type === 'unverified' && (
        <a className="block text-sm font-bold text-primary" href="/verify-email">
          Request another verification email
        </a>
      )}
      <Button className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
