import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { useSession } from '@/app/session'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const schema = z.object({
  email: z.string().trim().max(254).pipe(z.email('Enter a valid email address.')),
})

export function ForgotPassword() {
  const { api } = useSession()
  const [sentTo, setSentTo] = useState('')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async ({ email }) => {
    try {
      const { response } = await api.POST('/api/auth/forgot-password', { body: { email } })
      if (!response.ok) throw new Error()

      setSentTo(email)
    } catch {
      setError('root', { message: 'Could not request a reset link. Please try again.' })
    }
  })

  if (sentTo) {
    return (
      <section className="account-card">
        <MailCheck aria-hidden className="size-10 text-primary" />
        <h1>Check your inbox</h1>
        {/* The server answers the same for unknown emails, so do not promise that a link was sent. */}
        <p role="status" className="break-words">
          If <strong>{sentTo}</strong> belongs to a verified account, a reset link will arrive
          shortly. It works once and expires soon.
        </p>
        <Button variant="outline" onClick={() => setSentTo('')}>
          Send again or change email
        </Button>
        <Link className="account-link" to="/login">
          Back to sign in
        </Link>
      </section>
    )
  }

  return (
    <section className="account-card">
      <h1>Forgot your password?</h1>
      <p className="text-sm text-muted-foreground">
        Enter the email you registered with. We’ll send you a link to choose a new password.
      </p>
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="field">
          Email
          <Input autoComplete="email" type="email" {...register('email')} />
        </label>
        {errors.email && <p role="alert">{errors.email.message}</p>}
        {errors.root && <p role="alert">{errors.root.message}</p>}
        <Button disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <Link className="account-link" to="/login">
        Back to sign in
      </Link>
    </section>
  )
}
