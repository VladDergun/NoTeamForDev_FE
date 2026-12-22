import type { ReactNode } from 'react'
import { ExternalLink, UserRound } from 'lucide-react'
import { fullName, type Profile } from './profile'

export function ProfileHeader({ profile, children }: { profile: Profile; children?: ReactNode }) {
  const name = fullName(profile)
  const handle = profile.username && '@' + profile.username

  return (
    <header className="flex items-center gap-4 bg-primary/5 p-6 sm:gap-6 sm:p-10">
      <div
        aria-hidden
        className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-2xl sm:size-20 sm:text-4xl font-extrabold text-primary-foreground"
      >
        {profile.username ? profile.username[0].toUpperCase() : <UserRound />}
      </div>
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight wrap-anywhere sm:text-3xl">
          {name || handle || 'Your profile'}
        </h1>
        {name && handle && <p className="break-all font-bold text-primary">{handle}</p>}
        {children}
      </div>
    </header>
  )
}

export function ProfileDetails({ profile }: { profile: Profile }) {
  const work = [
    ['Occupation', profile.currentOccupation],
    ['Company', profile.currentCompany],
  ].filter(([, value]) => value)

  return (
    <div className="flex flex-col gap-10 lg:flex-row lg:gap-16">
      {profile.bio && (
        <section className="min-w-0 max-w-4xl flex-1 space-y-3">
          <h2 className="text-lg font-extrabold">About</h2>
          <p className="leading-relaxed whitespace-pre-line wrap-anywhere">{profile.bio}</p>
        </section>
      )}
      {(work.length > 0 || profile.socialProfiles.length > 0) && (
        <div className="space-y-8 lg:ml-auto lg:w-80">
          {work.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold">Work</h2>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {work.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-bold wrap-anywhere">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {profile.socialProfiles.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-extrabold">Links</h2>
              <ul className="space-y-3">
                {profile.socialProfiles.map(({ name, url }) => (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      title={url}
                      className="inline-flex max-w-full items-center gap-2 font-bold text-primary hover:underline"
                    >
                      <span className="wrap-anywhere">{name}</span>
                      <ExternalLink aria-hidden size={14} className="shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
