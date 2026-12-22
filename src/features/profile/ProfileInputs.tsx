import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { cn } from '@/shared/lib/utils'
import type { components } from '@/shared/api/schema'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { Button } from '@/shared/components/ui/button'

type Schemas = components['schemas']
export type ProfileFields = Schemas['SetUsernameRequestDto'] &
  Schemas['SetGeneralInfoRequestDto'] & {
    socialProfiles: Schemas['SocialProfileItemDto'][]
  }

export function UsernameInput() {
  const { register } = useFormContext<ProfileFields>()

  return (
    <label className="field">
      Username
      <Input
        required
        autoComplete="username"
        placeholder="ada_dev"
        maxLength={30}
        {...register('username')}
      />
    </label>
  )
}

const fields = [
  ['firstName', 'First name', 100],
  ['middleName', 'Middle name', 100],
  ['lastName', 'Last name', 100],
  ['currentOccupation', 'Current occupation', 200],
  ['currentCompany', 'Current company', 200],
] as const

export function GeneralInfoInputs() {
  const { register } = useFormContext<ProfileFields>()

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {fields.map(([name, label, max]) => (
          <label
            key={name}
            className={cn(
              'field',
              name.startsWith('current') ? 'lg:col-span-3' : 'lg:col-span-2',
              name === 'lastName' && 'sm:max-lg:col-span-2',
            )}
          >
            {label}
            <Input maxLength={max} {...register(name)} />
          </label>
        ))}
      </div>
      <label className="field">
        Bio
        <Textarea
          className="min-h-40"
          maxLength={2000}
          placeholder="What are you building or learning?"
          {...register('bio')}
        />
      </label>
    </>
  )
}

export function SocialInputs() {
  const { register, control } = useFormContext<ProfileFields>()
  const { fields, append, remove } = useFieldArray({ control, name: 'socialProfiles' })

  return (
    <>
      {fields.map((field, index) => (
        <div key={field.id} className="flex items-end gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-[1fr_2fr]">
            <label className="field">
              Name
              <Input
                placeholder="GitHub"
                maxLength={50}
                {...register(`socialProfiles.${index}.name`)}
              />
            </label>
            <label className="field">
              URL
              <Input
                type="url"
                maxLength={2048}
                placeholder="https://github.com/…"
                {...register(`socialProfiles.${index}.url`)}
              />
            </label>
          </div>
          <Button
            type="button"
            aria-label={'Remove link ' + (index + 1)}
            variant="ghost"
            className="h-12 px-3"
            onClick={() => remove(index)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      {fields.length < 10 && (
        <Button variant="outline" type="button" onClick={() => append({ name: '', url: '' })}>
          <Plus />
          Add link
        </Button>
      )}
    </>
  )
}
