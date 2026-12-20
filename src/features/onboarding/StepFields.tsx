import { Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import type { components } from '@/shared/api/schema'
import { Input } from '@/shared/components/ui/input'
import { Button } from '@/shared/components/ui/button'

type Schemas = components['schemas']
export type ProfileFields = Schemas['SetUsernameRequestDto'] &
  Schemas['SetGeneralInfoRequestDto'] & {
    socialProfiles: Schemas['SocialProfileItemDto'][]
  }

export function UsernameFields() {
  const { register } = useFormContext<ProfileFields>()

  return (
    <>
      <h1>Choose a username</h1>
      <p className="text-sm text-muted-foreground">
        This is the only required step. Use 3–30 letters (A–Z), digits or underscores. Your username
        will be saved in lowercase.
      </p>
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
    </>
  )
}

const fields = [
  ['firstName', 'First name', 100],
  ['middleName', 'Middle name', 100],
  ['lastName', 'Last name', 100],
  ['currentOccupation', 'Current occupation', 200],
  ['currentCompany', 'Current company', 200],
] as const

export function GeneralInfoFields() {
  const { register } = useFormContext<ProfileFields>()

  return (
    <>
      <h1>Tell us about yourself</h1>
      <p className="text-sm text-muted-foreground">
        All fields are optional. Share as much as you like.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label, max]) => (
          <label key={name} className={name === 'lastName' ? 'field sm:col-span-2' : 'field'}>
            {label}
            <Input maxLength={max} {...register(name)} />
          </label>
        ))}
      </div>
      <label className="field">
        Bio
        <textarea
          className="min-h-24 rounded-xl border bg-background p-3"
          maxLength={2000}
          placeholder="What are you building or learning?"
          {...register('bio')}
        />
      </label>
    </>
  )
}

export function SocialFields() {
  const { register, control } = useFormContext<ProfileFields>()
  const { fields, append, remove } = useFieldArray({ control, name: 'socialProfiles' })

  return (
    <>
      <h1>Add social links</h1>
      <p className="text-sm text-muted-foreground">
        Optionally share up to 10 profiles or portfolio links. Use a full URL starting with https://
        or http://.
      </p>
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
            className="px-2"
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
