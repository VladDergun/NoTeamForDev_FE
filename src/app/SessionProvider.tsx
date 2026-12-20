import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createSession, type CurrentUser } from '@/shared/api/client'
import { SessionContext } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const queries = useQueryClient()
  // Undefined means restoration is pending. Null means the visitor is anonymous.
  const [user, setUser] = useState<CurrentUser | null>()

  const [session] = useState(() => {
    let identity: string | null = null

    return createSession((next) => {
      const key = next ? next.id + ':' + next.role : null
      // A new account or role must never inherit cached drafts.
      if (identity !== key) queries.clear()

      identity = key
      setUser(next)
    })
  })

  useEffect(() => {
    // A missing session or offline API should still allow public navigation.
    void session.refresh().catch(() => undefined)
  }, [session])

  if (user === undefined) {
    return (
      <p role="status" className="p-8 text-center">
        Loading NoTeamForDev…
      </p>
    )
  }

  return <SessionContext.Provider value={{ ...session, user }}>{children}</SessionContext.Provider>
}
