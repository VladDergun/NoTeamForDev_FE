import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { useSession } from '@/app/session'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { newPassword, newPasswordHint } from './password'

const schema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine(({ password, confirm }) => password === confirm, {
    path: ['confirm'],
    message: 'Passwords do not match.',
  })

/** The server's complaint about the password itself. Any other 400 means the link is unusable. */
function passwordError(error: unknown) {
  const { errors } = (error ?? {}) as { errors?: Record<string, string[]> }
  return errors?.NewPassword?.[0]
}

export function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const { api, user, logout } = useSession()
  const navigate = useNavigate()
  const [invalidLink, setInvalidLink] = useState(!token)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async ({ password }) => {
    if (!token) return

    try {
      const { error, response } = await api.POST('/api/auth/reset-password', {
        body: { token, newPassword: password },
      })

      if (response.status === 400) {
        const message = passwordError(error)
        if (message) setError('password', { message })
        else setInvalidLink(true)
        return
      }
      if (!response.ok) throw new Error()
    } catch {
      setError('root', { message: 'Could not change your password. Please try again.' })
      return
    }

    // The reset ended every session on the server, so do not leave a signed-in page behind.
    if (user) await logout().catch(() => undefined)
    navigate('/login', { replace: true, state: { passwordReset: true } })
  })

  if (invalidLink) {
    return (
      <section className="account-card">
        <h1>Request a new link</h1>
        <p role="alert">This reset link is invalid, has expired or has already been used.</p>
        <Button asChild>
          <Link to="/forgot-password">Get a new reset link</Link>
        </Button>
        <Link className="account-link" to="/login">
          Back to sign in
        </Link>
      </section>
    )
  }

  return (
    <section className="account-card">
      <h1>Choose a new password</h1>
      <p className="text-sm text-muted-foreground">
        You’ll be signed out on all devices and can then sign in with the new password.
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="field">
          New password
          <Input
            type="password"
            autoComplete="new-password"
            aria-describedby="password-help"
            {...register('password')}
          />
        </label>
        <p id="password-help" className="text-sm text-muted-foreground">
          {newPasswordHint}
        </p>
        {errors.password && <p role="alert">{errors.password.message}</p>}
        <label className="field">
          Confirm new password
          <Input type="password" autoComplete="new-password" {...register('confirm')} />
        </label>
        {errors.confirm && <p role="alert">{errors.confirm.message}</p>}
        {errors.root && <p role="alert">{errors.root.message}</p>}
        <Button disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Saving…' : 'Change password'}
        </Button>
      </form>
    </section>
  )
}
