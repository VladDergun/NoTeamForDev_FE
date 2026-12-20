import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, MailCheck } from 'lucide-react'
import { useSession } from '@/app/session'
import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'
import { ResendVerification } from './ResendVerification'

const schema = z
  .object({
    email: z.string().trim().max(254).pipe(z.email('Enter a valid email address.')),
    password: z
      .string()
      .min(12, 'Use at least 12 characters.')
      .max(64, 'Use at most 64 characters.')
      .regex(/\p{Lu}/u, 'Include an uppercase letter.')
      .regex(/\p{Ll}/u, 'Include a lowercase letter.')
      .regex(/[0-9]/, 'Include a number.'),
    confirm: z.string(),
  })
  .refine(({ password, confirm }) => password === confirm, {
    path: ['confirm'],
    message: 'Passwords do not match.',
  })

export function Registration() {
  const { api, user } = useSession()
  const [pendingEmail, setPendingEmail] = useState('')
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) })

  if (user) return <Navigate replace to="/profile" />

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      const { response } = await api.POST('/api/auth/register', { body: { email, password } })

      if (response.status === 409) {
        setError('email', {
          type: 'duplicate',
          message: 'An account with this email already exists.',
        })
        return
      }
      if (!response.ok) throw new Error()

      reset()
      setPendingEmail(email)
    } catch {
      setError('root', {
        message: 'Could not create your account. Check your details and try again.',
      })
    }
  })

  if (pendingEmail) {
    return (
      <section className="account-card">
        <MailCheck aria-hidden className="size-10 text-primary" />
        <h1>Check your inbox</h1>
        <p className="break-words">
          We sent a link to <strong>{pendingEmail}</strong>. Verify your email to complete
          registration. You can set up your profile later.
        </p>
        <ResendVerification email={pendingEmail} />
        <Link className="account-link" to="/login" state={{ from: '/welcome' }}>
          Already verified? Sign in
        </Link>
        <Link className="account-link" to="/projects">
          Browse public projects
        </Link>
      </section>
    )
  }

  return (
    <section className="account-card">
      <div>
        <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-primary">
          Join NoTeamForDev
        </p>
        <h1>Create an account</h1>
      </div>
      <p className="text-sm text-muted-foreground">
        Verify your email to finish registration. Set up your developer profile whenever you’re
        ready.
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="field">
          Email
          <Input autoComplete="email" type="email" {...register('email')} />
        </label>
        {errors.email && <p role="alert">{errors.email.message}</p>}
        {errors.email?.type === 'duplicate' && (
          <Link className="account-link" to="/verify-email">
            Resend verification email
          </Link>
        )}
        <label className="field">
          Password
          <Input
            type="password"
            autoComplete="new-password"
            aria-describedby="password-help"
            {...register('password')}
          />
        </label>
        <p id="password-help" className="text-xs text-muted-foreground">
          12–64 characters, including uppercase and lowercase letters and a number.
        </p>
        {errors.password && <p role="alert">{errors.password.message}</p>}
        <label className="field">
          Confirm password
          <Input type="password" autoComplete="new-password" {...register('confirm')} />
        </label>
        {errors.confirm && <p role="alert">{errors.confirm.message}</p>}
        {errors.root && <p role="alert">{errors.root.message}</p>}
        <Button disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Sending…' : 'Send verification email'}
          <ArrowRight />
        </Button>
      </form>
      <p className="text-center text-sm">
        Already registered?{' '}
        <Link className="account-link" to="/login">
          Sign in
        </Link>
      </p>
    </section>
  )
}
