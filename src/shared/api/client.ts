import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

export type CurrentUser = components['schemas']['CurrentUserResponseDto']
type Credentials = components['schemas']['LoginRequestDto']

export class ApiError extends Error {
  readonly status: number
  /** The problem details body, if the server sent one. */
  readonly problem: unknown

  constructor(status: number, message: string, problem?: unknown) {
    super(message)
    this.status = status
    this.problem = problem
  }
}

// Public reads still return 200 when a JWT expires. Refresh before sending them
// so an administrator does not silently lose draft visibility. The server verifies the token.
function expiresSoon(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' && exp * 1000 <= Date.now() + 15000
  } catch {
    return false
  }
}

function loginErrorMessage(status: number) {
  switch (status) {
    case 403:
      return 'Verify your email before signing in.'
    case 404:
      return 'Email or password is incorrect.'
    default:
      return 'Sign-in failed. Please try again.'
  }
}

export function createSession(onChange: (user: CurrentUser | null) => void) {
  const options = {
    baseUrl: window.location.origin,
    credentials: 'include' as const,
    fetch: (request: Request) => fetch(request),
  }

  // Authentication requests bypass the retry path so refresh can never call itself.
  const auth = createClient<paths>(options)

  let token: string | undefined
  let refreshTask: Promise<void> | undefined

  // A delayed response must not restore a session after logout or a new login.
  let generation = 0

  function clear() {
    generation++
    token = undefined
    onChange(null)
  }

  async function identify(accessToken: string, version: number) {
    const { data, response } = await auth.GET('/api/auth/me', {
      headers: { Authorization: 'Bearer ' + accessToken },
    })

    if (!data) throw new ApiError(response.status, 'Could not load your account.')
    if (version !== generation) return

    token = accessToken
    onChange(data)
  }

  async function rotate(version: number) {
    try {
      const { data, response } = await auth.POST('/api/auth/refresh')
      if (version !== generation) return

      if (response.status === 401) {
        clear()
        return
      }

      if (!data) throw new ApiError(response.status, 'Could not refresh your session.')
      await identify(data.accessToken, version)
    } catch (error) {
      if (version === generation) clear()
      throw error
    }
  }

  function refresh() {
    // The server rotates the cookie on use. Concurrent callers share one refresh.
    refreshTask ??= rotate(generation).finally(() => {
      refreshTask = undefined
    })

    return refreshTask
  }

  async function login(body: Credentials) {
    await refreshTask

    const version = ++generation
    const { data, response } = await auth.POST('/api/auth/login', { body })

    if (!data) {
      throw new ApiError(response.status, loginErrorMessage(response.status))
    }

    await identify(data.accessToken, version)
  }

  async function logout() {
    clear()

    // Let an in-flight rotation finish so logout revokes the newest cookie.
    await refreshTask?.catch(() => undefined)
    const { response } = await auth.POST('/api/auth/logout')
    if (!response.ok) throw new ApiError(response.status, 'Could not revoke the session.')
  }

  async function authorizedFetch(request: Request) {
    if (token && expiresSoon(token)) await refresh()

    const requestToken = token
    if (!requestToken) return fetch(request)

    const version = generation
    request.headers.set('Authorization', 'Bearer ' + requestToken)
    const retry = request.clone()
    const response = await fetch(request)

    if (response.status !== 401 || generation !== version) return response

    // Another request may already have refreshed the token while this one was pending.
    if (requestToken === token) await refresh()
    if (!token || generation !== version) return response

    retry.headers.set('Authorization', 'Bearer ' + token)
    return fetch(retry)
  }

  const api = createClient<paths>({ ...options, fetch: authorizedFetch })

  async function reloadUser() {
    const version = generation
    const { data, response } = await api.GET('/api/auth/me')
    if (version !== generation) return
    if (!data) throw new ApiError(response.status, 'Could not load your profile.')

    onChange(data)
  }

  return {
    api,
    reloadUser,
    refresh,
    login,
    logout,
  }
}
