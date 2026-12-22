import { GeneralInfoInputs, SocialInputs, UsernameInput } from '@/features/profile/ProfileInputs'

export function UsernameFields() {
  return (
    <>
      <h1>Choose a username</h1>
      <p className="text-sm text-muted-foreground">
        This is the only required step. Use 3–30 letters (A–Z), digits or underscores. Your username
        will be saved in lowercase, is visible to everyone and can’t be changed later.
      </p>
      <UsernameInput />
    </>
  )
}

export function GeneralInfoFields() {
  return (
    <>
      <h1>Tell us about yourself</h1>
      <p className="text-sm text-muted-foreground">
        All fields are optional. Anything you add here is visible to everyone on your public
        profile.
      </p>
      <GeneralInfoInputs />
    </>
  )
}

export function SocialFields() {
  return (
    <>
      <h1>Add social links</h1>
      <p className="text-sm text-muted-foreground">
        Optionally share up to 10 profiles or portfolio links. Use a full URL starting with https://
        or http://. Links are visible to everyone.
      </p>
      <SocialInputs />
    </>
  )
}
