import { expect, it } from 'vitest'
import { descriptionSchema, newBlock, type BlockType } from './description'

const block = (type: BlockType, text: string, language = '') => ({ type, text, language })
const message = (blocks: unknown) => descriptionSchema.safeParse(blocks).error?.issues[0].message

it('keeps the whitespace in text and code', () => {
  const blocks = [block('Text', '  - one\n    - two\n'), block('Code', '\tindented\n', 'cs')]

  expect(descriptionSchema.parse(blocks)).toEqual(blocks)
})

it.each([
  ['no blocks', [], 'Add at least one block.'],
  ['a blank block', [newBlock('Text')], 'Fill in or remove this block.'],
  ['a long header', [block('Header', 'a'.repeat(151))], 'Use at most 150 characters.'],
  ['a long language', [block('Code', 'x', 'a'.repeat(31))], 'Use at most 30 characters.'],
  ['too many blocks', Array(101).fill(block('Text', 'a')), 'Use at most 100 blocks.'],
  [
    'too much text in total',
    [block('Text', 'a'.repeat(20000)), block('Text', 'b')],
    'Use at most 20,000 characters in all blocks together.',
  ],
])('rejects %s', (_, blocks, expected) => {
  expect(message(blocks)).toBe(expected)
})
