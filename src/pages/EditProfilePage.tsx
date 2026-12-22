import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { FormProvider, useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router'
import { toast } from 'sonner'
import { useSession } from '@/app/session'
import { toFields, type Profile } from '@/features/profile/profile'
import {
  GeneralInfoInputs,
  SocialInputs,
  type ProfileFields,
} from '@/features/profile/ProfileInputs'
import { useProfile, useSaveSection } from '@/features/profile/queries'
import type { EditableSection } from '@/features/profile/save-section'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'

export function EditProfilePage() {
  const { user } = useSession()
  const { data: profile, error, isFetchedAfterMount, refetch } = useProfile({ once: true })

  // The username step creates the profile. Until then there is nothing the other forms could save to.
  if (!user?.username) return <Navigate replace to="/onboarding" />

  return (
    <div className="space-y-6">
      <Link
        to="/profile"
        className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft size={16} />
        Back to profile
      </Link>
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Edit profile</h1>
        <p className="text-muted-foreground">
          Everything on this page is visible to everyone on{' '}
          <Link to={'/users/' + user.username} className="font-bold text-primary hover:underline">
            your public profile
          </Link>
          . Your email stays private, and your username @{user.username} can’t be changed.
        </p>
      </div>
      {error ? (
        <div role="alert" className="space-y-4">
          <p>Could not load your profile.</p>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      ) : !profile || !isFetchedAfterMount ? (
        // Saving replaces a whole section, so never start a form from an older cached copy.
        <p role="status">Loading your profile…</p>
      ) : (
        <>
          <SectionForm
            section="GeneralInfo"
            profile={profile}
            title="General info"
            hint="All fields are optional. Clear a field to remove it from your profile."
          >
            <GeneralInfoInputs />
          </SectionForm>
          <SectionForm
            section="SocialProfiles"
            profile={profile}
            title="Social links"
            hint="Up to 10 links. Use a full URL starting with https:// or http://."
          >
            <SocialInputs />
          </SectionForm>
        </>
      )}
    </div>
  )
}

function SectionForm({
  section,
  profile,
  title,
  hint,
  children,
}: {
  section: EditableSection
  profile: Profile
  title: string
  hint: string
  children: ReactNode
}) {
  const form = useForm<ProfileFields>({ defaultValues: toFields(profile) })
  const { mutate, isPending, error } = useSaveSection(section)
  const { isDirty } = form.formState
  const headingId = section + '-heading'

  function save(values: ProfileFields) {
    mutate(values, {
      onSuccess: (saved) => {
        // Show the values as stored, e.g. trimmed, and make them the new starting point.
        form.reset(toFields({ ...profile, ...saved }))
        toast.success(title + ' saved')
      },
    })
  }

  return (
    <FormProvider {...form}>
      <form
        aria-labelledby={headingId}
        className="rounded-3xl border bg-card p-6 shadow-sm sm:p-10"
        onSubmit={form.handleSubmit(save)}
      >
        <fieldset
          className="grid min-w-0 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12"
          disabled={isPending}
          aria-busy={isPending}
        >
          <div className="space-y-2">
            <h2 id={headingId} className="text-xl font-extrabold tracking-tight">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground">{hint}</p>
          </div>
          <div className="min-w-0 space-y-6">
            {children}
            {error && (
              <p role="alert">
                {error instanceof ApiError
                  ? error.message
                  : 'Cannot reach the server. Please try again.'}
              </p>
            )}
            <div className="flex items-center gap-3 border-t pt-5">
              <Button type="submit" disabled={!isDirty}>
                {isPending ? 'Saving…' : 'Save'}
              </Button>
              {isDirty && !isPending && (
                <span className="text-sm text-muted-foreground">Unsaved changes</span>
              )}
            </div>
          </div>
        </fieldset>
      </form>
    </FormProvider>
  )
}
