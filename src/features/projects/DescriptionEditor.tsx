import { ArrowDown, ArrowUp, Code, Heading, Pilcrow, Trash2 } from 'lucide-react'
import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { newBlock, type BlockType } from './description'
import type { ProjectFields, ProjectInput } from './project'

const icons = {
  Header: Heading,
  Text: Pilcrow,
  Code,
}
const types = Object.keys(icons) as BlockType[]

type Form = UseFormReturn<ProjectFields, unknown, ProjectInput>

/** Builds the project description out of header, text and code blocks. */
export function DescriptionEditor({ form }: { form: Form }) {
  const { fields, append, insert, move, remove } = useFieldArray({
    control: form.control,
    name: 'fullDescription',
  })
  const { errors } = form.formState
  // Our resolver reports a problem with the whole list as root, and setError as a plain message.
  const listError = errors.fullDescription?.root?.message ?? errors.fullDescription?.message

  function removeBlock(index: number) {
    const block = form.getValues(`fullDescription.${index}`)
    remove(index)

    if (block.text.trim()) {
      toast(block.type + ' block removed', {
        action: { label: 'Undo', onClick: () => insert(index, block) },
      })
    }
  }

  return (
    <div className="space-y-5">
      {fields.map((field, index) => {
        const Icon = icons[field.type]
        const name = `${field.type} block ${index + 1}`

        return (
          <div
            key={field.id}
            role="group"
            aria-label={name}
            className="space-y-4 rounded-2xl border p-4 sm:p-6"
          >
            <div className="flex items-center gap-1">
              <span className="mr-auto flex items-center gap-2 text-sm font-extrabold text-primary">
                <Icon aria-hidden size={18} />
                {field.type}
              </span>
              <Button
                type="button"
                variant="ghost"
                className="size-10 p-0"
                aria-label={`Move ${name} up`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="size-10 p-0"
                aria-label={`Move ${name} down`}
                disabled={index === fields.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="size-10 p-0"
                aria-label={`Remove ${name}`}
                onClick={() => removeBlock(index)}
              >
                <Trash2 />
              </Button>
            </div>
            <BlockFields form={form} type={field.type} index={index} />
          </div>
        )
      })}

      {listError && <p role="alert">{listError}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {types.map((type) => {
          const Icon = icons[type]
          return (
            <Button
              key={type}
              type="button"
              variant="outline"
              onClick={() => append(newBlock(type))}
            >
              <Icon />
              Add {type.toLowerCase()}
            </Button>
          )
        })}
      </div>
    </div>
  )
}

function BlockFields({ form, type, index }: { form: Form; type: BlockType; index: number }) {
  const text = form.register(`fullDescription.${index}.text`)
  const errors = form.formState.errors.fullDescription?.[index]

  switch (type) {
    case 'Header':
      return (
        <Field
          hideLabel
          label="Header"
          hint="A short title for the next part."
          error={errors?.text?.message}
        >
          {(control) => <Input className="h-14 text-xl font-extrabold" {...control} {...text} />}
        </Field>
      )
    case 'Text':
      return (
        <Field
          hideLabel
          label="Text"
          hint="Markdown works here, e.g. **bold** or a list. Images and HTML are not shown."
          error={errors?.text?.message}
        >
          {(control) => <Textarea className="min-h-48" {...control} {...text} />}
        </Field>
      )
    case 'Code':
      return (
        <>
          <Field
            label="Language"
            hint="Optional. Shown above the code."
            error={errors?.language?.message}
          >
            {(control) => (
              <Input
                className="max-w-xs"
                placeholder="ts"
                autoCapitalize="none"
                {...control}
                {...form.register(`fullDescription.${index}.language`)}
              />
            )}
          </Field>
          <Field
            hideLabel
            label="Code"
            hint="Shown exactly as typed."
            error={errors?.text?.message}
          >
            {(control) => (
              <Textarea
                className="min-h-48 font-mono text-sm"
                spellCheck={false}
                autoCapitalize="none"
                wrap="off"
                {...control}
                {...text}
              />
            )}
          </Field>
        </>
      )
  }
}
