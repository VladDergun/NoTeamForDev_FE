import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { FormProvider, useForm } from 'react-hook-form'
import { ArrowRight } from 'lucide-react'
import { useSession } from '@/app/session'
import { Button } from '@/shared/components/ui/button'
import { Progress } from '@/features/onboarding/Progress'
import { UsernameFields, GeneralInfoFields, SocialFields } from '@/features/onboarding/StepFields'
import type { ProfileFields } from '@/features/profile/ProfileInputs'
import {
  saveSection,
  validationMessage,
  type ProfileSection,
} from '@/features/profile/save-section'

export function OnboardingPage() {
  const { user } = useSession()
  if (!user || user.onboardingStep === 'Completed') return <Navigate replace to="/profile" />

  // Use the saved step as the key so the next form starts without the previous inputs or errors.
  return <StepForm key={user.onboardingStep} step={user.onboardingStep} />
}

function StepForm({ step }: { step: ProfileSection }) {
  const navigate = useNavigate()
  const { api, reloadUser } = useSession()
  const form = useForm<ProfileFields>({
    defaultValues: { socialProfiles: [{ name: '', url: '' }] },
  })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [needsReload, setNeedsReload] = useState(false)

  async function sync() {
    try {
      await reloadUser()
      setNeedsReload(false)
    } catch {
      // A successful write must never be resubmitted just because the next read failed.
      setNeedsReload(true)
      setError('Could not reload your progress. Try loading it again.')
    }
  }

  async function advance(values?: ProfileFields) {
    setPending(true)
    setError('')

    try {
      if (needsReload) {
        await sync()
        return
      }

      const result = values
        ? await saveSection(api, step, values)
        : await api.POST('/api/profile/onboarding/skip', { body: { step } })

      if (result.response.ok) {
        await sync()
      } else if (result.response.status === 409) {
        setError(
          step === 'Username'
            ? 'That username is taken. Please choose another.'
            : 'Your progress has changed. Please check the current step.',
        )
        await sync()
      } else {
        setError(
          validationMessage(result.error) ??
            'Could not save your progress. Check the details and try again.',
        )
      }
    } catch {
      setError('Cannot reach the server. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="account-card max-w-3xl">
      <Progress step={step} />
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit((values) => advance(values))}>
          <fieldset className="min-w-0 space-y-5" disabled={pending} aria-busy={pending}>
            {step === 'Username' && <UsernameFields />}
            {step === 'GeneralInfo' && <GeneralInfoFields />}
            {step === 'SocialProfiles' && <SocialFields />}
            {error && <p role="alert">{error}</p>}
            <div className="flex flex-wrap items-center gap-2 border-t pt-5">
              {needsReload ? (
                <Button type="button" onClick={() => advance()}>
                  Reload progress
                </Button>
              ) : (
                <>
                  <Button type="submit">
                    {step === 'SocialProfiles' ? 'Finish onboarding' : 'Save and continue'}
                    <ArrowRight />
                  </Button>
                  {step !== 'Username' && (
                    <Button type="button" variant="outline" onClick={() => advance()}>
                      Skip step
                    </Button>
                  )}
                </>
              )}
              <Button
                type="button"
                className="sm:ml-auto"
                variant="ghost"
                onClick={() => navigate('/profile')}
              >
                Finish later
              </Button>
            </div>
          </fieldset>
        </form>
      </FormProvider>
    </section>
  )
}
