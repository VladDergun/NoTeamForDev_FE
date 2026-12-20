import { useState } from 'react'
import { useSession } from '@/app/session'
import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'

export function ResendVerification({ email }: { email?: string }) {
  const { api } = useSession()
  const [status, setStatus] = useState<'ready' | 'sending' | 'sent' | 'failed'>('ready')

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault()
        const address = email ?? String(new FormData(event.currentTarget).get('email')).trim()
        setStatus('sending')
        try {
          const { response } = await api.POST('/api/auth/resend-verification', {
            body: { email: address },
          })
          setStatus(response.ok ? 'sent' : 'failed')
        } catch {
          setStatus('failed')
        }
      }}
    >
      {!email && (
        <label className="field">
          Email
          <Input required type="email" autoComplete="email" name="email" maxLength={254} />
        </label>
      )}
      <Button variant="outline" type="submit" disabled={status === 'sending'}>
        Resend verification email
      </Button>
      {status === 'sent' && (
        <p role="status">If this account needs verification, a link will arrive shortly.</p>
      )}
      {status === 'failed' && (
        <p role="alert">Could not request a verification email. Please try again.</p>
      )}
    </form>
  )
}
