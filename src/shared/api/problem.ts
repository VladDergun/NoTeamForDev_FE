import { ApiError } from './client'

type Problem = { code?: string; detail?: string; errors?: Record<string, string[]> }

function problemOf(error: ApiError) {
  return (error.problem ?? {}) as Problem
}

/** An error for a failed request about one record, e.g. `Could not delete this project.` */
export function recordError(status: number, problem: unknown, action: string, noun: string) {
  const message =
    status === 404
      ? `This ${noun} no longer exists. It may have been deleted elsewhere.`
      : `Could not ${action} this ${noun}. Please try again.`

  return new ApiError(status, message, problem)
}

/** An error for a request that the server can refuse with a `code` and an explanation for the user. */
export function refusal(status: number, problem: unknown, fallback: string) {
  const { code, detail } = (problem ?? {}) as Problem

  return new ApiError(status, (code && detail) || fallback, problem)
}

export function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Cannot reach the server. Please try again.'

  // Repeating a conflicting request does not help, so prefer the server's explanation.
  return (error.status === 409 && problemOf(error).detail) || error.message
}

export type Conflict = 'stale' | 'duplicate' | 'work-field'

/**
 * Why the server answered 409. Its only machine-readable part is the status, so this depends on the
 * wording in DatabaseConflictExceptionHandler. An unknown wording returns undefined.
 */
export function conflictOf(error: unknown): Conflict | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return

  const { detail = '' } = problemOf(error)
  if (detail.includes('changed by someone else')) return 'stale'
  if (detail.includes('same unique value')) return 'duplicate'
  if (detail.includes('work field is assigned')) return 'work-field'
}

/** The first validation message for each form field: `Tags[0]` and `Tags` both belong to `tags`. */
export function fieldMessages(error: unknown) {
  const messages: Record<string, string> = {}
  if (!(error instanceof ApiError)) return messages

  for (const [path, [message]] of Object.entries(problemOf(error).errors ?? {})) {
    const [name] = path.split(/[.[]/)
    messages[name.charAt(0).toLowerCase() + name.slice(1)] ??= message
  }

  return messages
}
