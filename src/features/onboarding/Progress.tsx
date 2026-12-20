import { Check } from 'lucide-react'
import type { CurrentUser } from '@/shared/api/client'
import { cn } from '@/shared/lib/utils'

type Step = CurrentUser['onboardingStep']

const steps = [
  { key: 'Username', label: 'Username' },
  { key: 'GeneralInfo', label: 'General info' },
  { key: 'SocialProfiles', label: 'Social links' },
] as const

export function Progress({ step }: { step: Step }) {
  const count = step === 'Completed' ? steps.length : steps.findIndex((item) => item.key === step)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 text-sm">
        <h2 className="font-extrabold">Profile setup</h2>
        <span className="text-muted-foreground" aria-live="polite">
          {count} of {steps.length} steps complete
        </span>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {steps.map(({ key, label }, index) => {
          const finished = index < count
          const current = key === step

          return (
            <li
              key={key}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'flex flex-col gap-2 text-xs sm:text-sm font-bold text-muted-foreground',
                current && 'text-primary',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'h-1.5 rounded-full bg-muted',
                  current && 'bg-primary/30',
                  finished && 'bg-primary',
                )}
              />
              <span className="flex items-center gap-1.5">
                {finished ? (
                  <Check aria-label="Complete" className="size-4 text-primary" />
                ) : (
                  <span
                    className={cn(
                      'hidden sm:grid size-5 place-items-center rounded-full bg-muted text-xs',
                      current && 'bg-primary text-primary-foreground',
                    )}
                  >
                    {index + 1}
                  </span>
                )}
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
