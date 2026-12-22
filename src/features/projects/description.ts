import { z } from 'zod'
import type { components } from '@/shared/api/schema'

export type Block = components['schemas']['DescriptionBlockItemDto']
export type BlockType = Block['type']

export function newBlock(type: BlockType) {
  return { type, text: '', language: '' }
}

const blockSchema = z
  .object({
    type: z.enum(['Header', 'Text', 'Code']),
    // Only checked, not trimmed: whitespace means something in Markdown and code.
    text: z.string().refine((text) => text.trim(), 'Fill in or remove this block.'),
    language: z.string().trim().max(30, 'Use at most 30 characters.'),
  })
  .refine(({ type, text }) => type !== 'Header' || text.trim().length <= 150, {
    path: ['text'],
    message: 'Use at most 150 characters.',
  })

/** Rules for the blocks. They match ProjectInputValidator on the server, which checks them again. */
export const descriptionSchema = z
  .array(blockSchema)
  .min(1, 'Add at least one block.')
  .max(100, 'Use at most 100 blocks.')
  .refine(
    (blocks) => blocks.reduce((length, { text }) => length + text.length, 0) <= 20000,
    'Use at most 20,000 characters in all blocks together.',
  )
