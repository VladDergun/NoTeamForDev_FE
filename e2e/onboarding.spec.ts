import { test, expect, type Page } from '@playwright/test'
import type { components } from '../src/shared/api/schema.js'

type User = components['schemas']['CurrentUserResponseDto']
type Profile = components['schemas']['ProfileResponseDto']
const email = 'dev@example.test'
const password = 'ExamplePass123'

async function account(page: Page, step: User['onboardingStep'], signedIn = true) {
  const user: User = {
    id: '1',
    email,
    username: step === 'Username' ? null : 'ada_dev',
    role: 'user',
    onboardingStep: step,
  }
  const profile: Omit<Profile, 'username'> = {
    bio: null,
    firstName: null,
    middleName: null,
    lastName: null,
    currentOccupation: null,
    currentCompany: null,
    socialProfiles: [],
  }
  const skips: string[] = []
  let verified = signedIn
  const session = { accessToken: 'test-session' }

  await page.route('**/api/auth/refresh', (route) =>
    signedIn ? route.fulfill({ json: session }) : route.fulfill({ status: 401 }),
  )
  await page.route('**/api/auth/register', (route) => route.fulfill({ json: '1' }))
  await page.route('**/api/auth/verify-email', (route) => {
    verified = route.request().postDataJSON().token === 'test-link'
    return route.fulfill({ status: verified ? 204 : 400 })
  })
  await page.route('**/api/auth/login', (route) => {
    signedIn = verified
    return signedIn
      ? route.fulfill({ json: session })
      : route.fulfill({ status: 403, json: { code: 'email_not_verified' } })
  })
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: user }))
  await page.route('**/api/profile', (route) =>
    route.fulfill({ json: { ...profile, username: user.username } }),
  )
  await page.route('**/api/users/*', (route) =>
    route
      .request()
      .url()
      .endsWith('/' + user.username)
      ? route.fulfill({ json: { ...profile, username: user.username } })
      : route.fulfill({ status: 404 }),
  )
  await page.route('**/api/projects?*', (route) =>
    route.fulfill({ json: { items: [], totalCount: 0, page: 1, pageSize: 12 } }),
  )
  await page.route('**/api/profile/username', (route) => {
    const { username } = route.request().postDataJSON()
    if (username === 'taken')
      return route.fulfill({ status: 409, json: { code: 'username_taken' } })
    user.username = username
    user.onboardingStep = 'GeneralInfo'
    return route.fulfill({ json: { username } })
  })
  await page.route('**/api/profile/onboarding/skip', (route) => {
    const { step } = route.request().postDataJSON()
    skips.push(step)
    user.onboardingStep = step === 'GeneralInfo' ? 'SocialProfiles' : 'Completed'
    return route.fulfill({ status: 204 })
  })
  return { user, profile, skips }
}

async function signIn(page: Page) {
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('registration requires email verification, then onboarding can wait', async ({ page }) => {
  await account(page, 'Username', false)
  await page.goto('/register')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Confirm password').fill(password)
  await page.getByRole('button', { name: 'Send verification email' }).click()
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible()

  await page.getByText('Already verified? Sign in').click()
  await signIn(page)
  await expect(page.getByRole('alert')).toContainText('Verify your email')
  await expect(page.getByText('Skip onboarding for now')).toHaveCount(0)

  await page.goto('/verify-email?token=test-link')
  await page.getByRole('button', { name: 'Verify email' }).click()
  await expect(page.getByRole('status')).toContainText('Email verified')
  await signIn(page)
  await page.getByText('Skip onboarding for now').click()
  await expect(page).toHaveURL(/\/projects$/)
  await expect(page.getByRole('heading', { name: 'Find your next project' })).toBeVisible()
  await page.getByRole('link', { name: 'Profile', exact: true }).click()
  await expect(page.getByText('0 of 3 steps complete')).toBeVisible()
})

test('finish later preserves the current step, and skipping advances only optional steps', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const { skips } = await account(page, 'Username')
  await page.goto('/profile')
  await page.getByText('Continue onboarding').click()
  await expect(page.getByRole('button', { name: 'Skip step' })).toHaveCount(0)
  await page.getByLabel('Username', { exact: true }).fill('taken')
  await page.getByText('Save and continue').click()
  await expect(page.getByRole('alert')).toContainText('taken')

  await page.getByLabel('Username', { exact: true }).fill('ada_dev')
  await page.getByText('Save and continue').click()
  await expect(page.getByLabel('First name')).toBeVisible()
  await page.getByText('Finish later').click()
  await page.reload()
  await expect(page.getByText('1 of 3 steps complete')).toBeVisible()
  await page.getByText('Continue onboarding').click()
  await expect(page.getByLabel('First name')).toBeVisible()
  expect(skips).toEqual([])

  await page.getByText('Skip step').click()
  await expect(page.getByRole('heading', { name: 'Add social links' })).toBeVisible()
  await page.getByText('Finish later').click()
  await expect(page.getByText('2 of 3 steps complete')).toBeVisible()
  await page.getByText('Continue onboarding').click()
  await page.getByText('Skip step').click()
  await expect(page.getByRole('link', { name: 'Edit profile' })).toBeVisible()
  await expect(page.getByText('Profile setup')).toHaveCount(0)
  expect(skips).toEqual(['GeneralInfo', 'SocialProfiles'])
})

test('saving optional fields completes the profile without skipping', async ({ page }) => {
  const { user, skips } = await account(page, 'GeneralInfo')
  await page.route('**/api/profile/general-info', (route) => {
    user.onboardingStep = 'SocialProfiles'
    return route.fulfill({ json: {} })
  })
  await page.route('**/api/profile/social-profiles', (route) => {
    user.onboardingStep = 'Completed'
    return route.fulfill({ json: {} })
  })
  await page.goto('/onboarding')
  await page.getByLabel('First name').fill('Ada')
  const info = page.waitForRequest('**/api/profile/general-info')
  await page.getByText('Save and continue').click()
  expect((await info).postDataJSON().firstName).toBe('Ada')

  await page.getByLabel('Name', { exact: true }).fill('Portfolio')
  await page.getByLabel('URL', { exact: true }).fill('https://example.test')
  const links = page.waitForRequest('**/api/profile/social-profiles')
  await page.getByRole('button', { name: 'Finish onboarding' }).click()
  expect((await links).postDataJSON().socialProfiles).toEqual([
    { name: 'Portfolio', url: 'https://example.test' },
  ])
  await expect(page.getByRole('link', { name: 'Edit profile' })).toBeVisible()
  expect(skips).toEqual([])
})

test('an expired verification link lets the user request another', async ({ page }) => {
  await account(page, 'Username', false)
  await page.route('**/api/auth/resend-verification', (route) => route.fulfill({ status: 202 }))
  await page.goto('/verify-email?token=expired')
  await page.getByRole('button', { name: 'Verify email' }).click()
  await expect(page.getByRole('alert')).toContainText('expired')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByText('Resend verification email').click()
  await expect(page.getByRole('status')).toContainText('a link will arrive')
})

test('signing in returns to profile editing, and a saved change shows on the profile', async ({
  page,
}) => {
  const { profile } = await account(page, 'Completed', false)
  Object.assign(profile, { firstName: 'Ada', currentCompany: 'Old Co' })
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ json: { accessToken: 'test-session' } }),
  )
  await page.route('**/api/profile/general-info', (route) => {
    const info = route.request().postDataJSON()
    Object.assign(profile, info)
    return route.fulfill({ json: info })
  })

  await page.goto('/profile/edit')
  await signIn(page)
  await expect(page).toHaveURL(/\/profile\/edit$/)
  await expect(page.getByLabel('First name')).toHaveValue('Ada')

  await page.getByLabel('Current company').fill('New Co')
  const form = page.getByRole('form', { name: 'General info' })
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('General info saved')).toBeVisible()

  await page.getByText('Back to profile').click()
  await expect(page.getByRole('heading', { name: 'Ada' })).toBeVisible()
  await expect(page.getByText('New Co')).toBeVisible()

  await page.getByText('View public profile').click()
  await expect(page).toHaveURL(/\/users\/ada_dev$/)
  await expect(page.getByText('New Co')).toBeVisible()
  await expect(page.getByText(email)).toHaveCount(0)
})

test('a visitor can open a public profile without signing in', async ({ page }) => {
  const { profile } = await account(page, 'Completed', false)
  Object.assign(profile, { firstName: 'Ada', bio: 'I build things.' })

  await page.goto('/users/ada_dev')
  await expect(page.getByRole('heading', { name: 'Ada' })).toBeVisible()
  await expect(page.getByText('I build things.')).toBeVisible()
  await expect(page.getByText('Edit profile')).toHaveCount(0)

  await page.goto('/users/nobody')
  await expect(page.getByRole('alert')).toContainText('Profile not found')
})

test('a forgotten password can be reset from the emailed link', async ({ page }) => {
  await account(page, 'Completed', false)
  await page.route('**/api/auth/forgot-password', (route) => route.fulfill({ status: 202 }))
  await page.route('**/api/auth/reset-password', (route) =>
    route.request().postDataJSON().token === 'test-link'
      ? route.fulfill({ status: 204 })
      : route.fulfill({ status: 400, body: 'Invalid or expired password reset token.' }),
  )
  const choosePassword = async () => {
    await page.getByLabel('New password', { exact: true }).fill(password)
    await page.getByLabel('Confirm new password').fill(password)
    await page.getByRole('button', { name: 'Change password' }).click()
  }

  await page.goto('/reset-password?token=expired')
  await choosePassword()
  await expect(page.getByRole('alert')).toContainText('expired')
  await page.getByText('Back to sign in').click()

  await page.getByText('Forgot password?').click()
  // The sign-in page also has an Email field, so wait until the new page has loaded.
  await expect(page.getByRole('heading', { name: 'Forgot your password?' })).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByRole('status')).toContainText('a reset link will arrive')

  await page.goto('/reset-password?token=test-link')
  await choosePassword()
  await expect(page.getByRole('status')).toContainText('Password changed')
  await expect(page).toHaveURL(/\/login$/)
})
