import { z } from 'zod'
import type { components } from '@/shared/api/schema'
import { descriptionSchema, newBlock } from './description'

export type Project = components['schemas']['ProjectResponseDto']

const maxTags = 20
const maxTagLength = 50

function splitTags(text: string) {
  return text
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
}

/** Rules for a project. They match ProjectInputValidator on the server, which checks them again. */
export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Use at least 3 characters.')
    .max(150, 'Use at most 150 characters.'),
  shortDescription: z
    .string()
    .trim()
    .min(10, 'Use at least 10 characters.')
    .max(300, 'Use at most 300 characters.'),
  fullDescription: descriptionSchema,
  tags: z
    .string()
    .transform(splitTags)
    .refine((tags) => tags.length <= maxTags, `Use at most ${maxTags} tags.`)
    .refine(
      (tags) => tags.every((tag) => tag.length <= maxTagLength),
      `Use at most ${maxTagLength} characters in each tag.`,
    )
    .refine(
      (tags) => new Set(tags.map((tag) => tag.toLowerCase())).size === tags.length,
      'Each tag can be used only once.',
    ),
  workFieldIds: z.array(z.string()).min(1, 'Choose at least one work field.'),
})

export type ProjectFields = z.input<typeof projectSchema>
export type ProjectInput = z.output<typeof projectSchema>

/** Form values for a saved project, or empty ones for a new project. */
export function toFields(project?: Project): ProjectFields {
  return {
    name: project?.name ?? '',
    shortDescription: project?.shortDescription ?? '',
    // Inputs need an empty string where the API has null.
    fullDescription: project?.fullDescription.map((block) => ({
      ...block,
      language: block.language ?? '',
    })) ?? [newBlock('Text')],
    tags: project?.tags.join(', ') ?? '',
    workFieldIds: project?.workFields.map((field) => field.id) ?? [],
  }
}
