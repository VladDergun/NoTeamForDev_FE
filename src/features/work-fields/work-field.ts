import { z } from 'zod'
import type { components } from '@/shared/api/schema'

export type WorkField = components['schemas']['WorkFieldResponseDto']

/** Rules for a work field. They match WorkFieldInputValidator on the server, which checks them again. */
export const workFieldSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters.')
    .max(100, 'Use at most 100 characters.'),
  description: z.string().trim().max(500, 'Use at most 500 characters.'),
})

export type WorkFieldFields = z.infer<typeof workFieldSchema>

/** Form values for a saved work field, or empty ones for a new work field. */
export function toFields(field?: WorkField): WorkFieldFields {
  return { name: field?.name ?? '', description: field?.description ?? '' }
}
