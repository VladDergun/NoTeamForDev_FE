import { z } from 'zod'

/** Rules for choosing a password. They match PasswordSettings on the server, which checks them again. */
export const newPassword = z
  .string()
  .min(12, 'Use at least 12 characters.')
  .max(64, 'Use at most 64 characters.')
  .regex(/\p{Lu}/u, 'Include an uppercase letter.')
  .regex(/\p{Ll}/u, 'Include a lowercase letter.')
  .regex(/[0-9]/, 'Include a number.')

export const newPasswordHint =
  '12–64 characters, including uppercase and lowercase letters and a number.'
