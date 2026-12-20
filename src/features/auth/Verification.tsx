import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { MailCheck } from 'lucide-react'
import { useSession } from '@/app/session'
import { Button } from '@/shared/components/ui/button'
import { ResendVerification } from './ResendVerification'

export function Verification() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const { api, user } = useSession()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'ready' | 'pending' | 'invalid' | 'failed'>('ready')

  // Consume the single-use token only after confirmation, never on a link preview.
  async function verify() {
    if (!token) return
    setStatus('pending')
    try {
      const { response } = await api.POST('/api/auth/verify-email', {
        body: { token },
        parseAs: 'text',
      })
      if (response.ok) {
        navigate(user ? '/profile' : '/login', { replace: true, state: { verified: true } })
        return
      }
      setStatus(response.status === 400 ? 'invalid' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section className="account-card">
      <MailCheck className="size-10 text-primary" aria-hidden />
      <h1>Verify your email</h1>
      {token && status !== 'invalid' ? (
        <>
          <p>Confirm your email address to complete registration. Profile setup is optional.</p>
          {status === 'failed' && <p role="alert">Verification failed. Please try again.</p>}
          <Button disabled={status === 'pending'} onClick={verify}>
            {status === 'pending' ? 'Verifying…' : 'Verify email'}
          </Button>
        </>
      ) : (
        <>
          {status === 'invalid' && (
            <p role="alert">
              This link has expired or has already been used. Sign in if you already verified your
              email.
            </p>
          )}
          <p>Request a new link using the email you registered with.</p>
          <ResendVerification />
        </>
      )}
      <Link className="account-link" to="/login">
        Back to sign in
      </Link>
    </section>
  )
}
