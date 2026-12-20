import { createContext, useContext } from 'react'
import type { createSession, CurrentUser } from '@/shared/api/client'

export const SessionContext = createContext<
  (ReturnType<typeof createSession> & { user: CurrentUser | null }) | null
>(null)

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('SessionProvider is missing')

  return session
}
