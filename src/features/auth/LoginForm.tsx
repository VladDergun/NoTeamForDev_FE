import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useSession } from '@/app/session'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
})

export function LoginForm({ verified = false }: { verified?: boolean }) {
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
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto mt-12 max-w-md space-y-5 rounded-3xl border bg-card p-8"
    >
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
      {verified && (
        <p role="status" className="text-sm text-muted-foreground">
          Email verified. Your registration is complete. Sign in to get started.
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
