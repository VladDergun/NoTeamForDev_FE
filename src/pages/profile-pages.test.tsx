import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { SessionContext } from '@/app/session'
import type { Profile } from '@/features/profile/profile'
import { createSession, type CurrentUser } from '@/shared/api/client'
import { EditProfilePage } from './EditProfilePage'
import { ProfilePage } from './ProfilePage'
import { UserPage } from './UserPage'

const user: CurrentUser = {
  id: '1',
  email: 'ada@example.test',
  username: 'ada_dev',
  role: 'user',
  onboardingStep: 'Completed',
}

const emptyProfile: Profile = {
  username: 'ada_dev',
  bio: null,
  firstName: null,
  middleName: null,
  lastName: null,
  currentOccupation: null,
  currentCompany: null,
  socialProfiles: [],
}

const fullProfile: Profile = {
  ...emptyProfile,
  bio: 'I build things.',
  firstName: 'Ada',
  lastName: 'Lovelace',
  currentOccupation: 'Engineer',
  currentCompany: 'Analytical Engines',
  socialProfiles: [{ name: 'GitHub', url: 'https://github.com/ada' }],
}

let saved: Profile
const reloadUser = vi.fn(async () => undefined)
const server = setupServer(http.get('*/api/profile', () => HttpResponse.json(saved)))

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  saved = fullProfile
  reloadUser.mockClear()
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function open(path: string, current: CurrentUser | null = user) {
  const router = createMemoryRouter(
    [
      { path: '/profile', element: <ProfilePage /> },
      { path: '/profile/edit', element: <EditProfilePage /> },
      { path: '/users/:username', element: <UserPage /> },
      { path: '/onboarding', element: <p>Onboarding page</p> },
    ],
    { initialEntries: [path] },
  )
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queries}>
      <SessionContext.Provider value={{ ...createSession(vi.fn()), user: current, reloadUser }}>
        <RouterProvider router={router} />
      </SessionContext.Provider>
    </QueryClientProvider>,
  )
}

const section = (name: string) => screen.findByRole('form', { name })

it('shows the saved profile', async () => {
  open('/profile')

  expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeVisible()
  expect(screen.getByText('@ada_dev')).toBeVisible()
  expect(screen.getByText('I build things.')).toBeVisible()
  expect(screen.getByText('Analytical Engines')).toBeVisible()

  const link = screen.getByRole('link', { name: 'GitHub' })
  expect(link).toHaveAttribute('href', 'https://github.com/ada')
  expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow')
})

it('explains an empty profile and still offers editing', async () => {
  saved = emptyProfile
  open('/profile')

  expect(await screen.findByRole('heading', { name: '@ada_dev' })).toBeVisible()
  expect(screen.getByText(/Your profile is empty/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'Edit profile' })).toBeVisible()
})

it('offers only onboarding before a username is chosen', async () => {
  saved = { ...emptyProfile, username: null }
  open('/profile', { ...user, username: null, onboardingStep: 'Username' })

  expect(await screen.findByRole('link', { name: /Continue onboarding/ })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Edit profile' })).not.toBeInTheDocument()
})

it('retries when the profile cannot be loaded', async () => {
  server.use(
    http.get('*/api/profile', () => new HttpResponse(null, { status: 500 }), { once: true }),
  )
  open('/profile')

  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeVisible()
})

it('keeps untouched fields when one general info field is cleared', async () => {
  let body: unknown
  server.use(
    http.put('*/api/profile/general-info', async ({ request }) => {
      body = await request.json()
      const { username: _, socialProfiles: __, ...info } = fullProfile
      return HttpResponse.json({ ...info, currentCompany: null })
    }),
  )
  open('/profile/edit')
  const form = within(await section('General info'))
  const save = form.getByRole('button', { name: 'Save' })
  expect(form.getByLabelText('First name')).toHaveValue('Ada')
  expect(save).toBeDisabled()

  await userEvent.clear(form.getByLabelText('Current company'))
  await userEvent.click(save)

  await vi.waitFor(() => expect(reloadUser).toHaveBeenCalledOnce())
  expect(body).toEqual({
    bio: 'I build things.',
    firstName: 'Ada',
    middleName: '',
    lastName: 'Lovelace',
    currentOccupation: 'Engineer',
    currentCompany: '',
  })
  await vi.waitFor(() => expect(save).toHaveTextContent('Save'))
  expect(save).toBeDisabled()
})

it('does not offer to change the username', async () => {
  open('/profile/edit')
  await section('General info')

  expect(screen.getByText(/your username @ada_dev can’t be changed/)).toBeVisible()
  expect(screen.queryByLabelText('Username')).not.toBeInTheDocument()
})

it('shows the server validation message for a link', async () => {
  server.use(
    http.put('*/api/profile/social-profiles', () =>
      HttpResponse.json(
        { errors: { 'SocialProfiles[1].Name': ['Name is required.'] } },
        { status: 400 },
      ),
    ),
  )
  open('/profile/edit')
  const form = within(await section('Social links'))

  await userEvent.click(form.getByRole('button', { name: 'Add link' }))
  await userEvent.type(form.getAllByLabelText('URL')[1], 'https://example.test')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await form.findByRole('alert')).toHaveTextContent('Name is required.')
})

it('does not offer empty forms when the profile cannot be loaded', async () => {
  server.use(http.get('*/api/profile', () => new HttpResponse(null, { status: 500 })))
  open('/profile/edit')

  expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible()
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
})

it('sends a user without a username to onboarding', async () => {
  open('/profile/edit', { ...user, username: null, onboardingStep: 'Username' })

  expect(await screen.findByText('Onboarding page')).toBeVisible()
})

it('shows a public profile to a visitor without edit controls', async () => {
  server.use(http.get('*/api/users/ada_dev', () => HttpResponse.json(fullProfile)))
  open('/users/ada_dev', null)

  expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'GitHub' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Edit profile' })).not.toBeInTheDocument()
})

it('offers editing on your own public profile, even without details', async () => {
  server.use(http.get('*/api/users/ada_dev', () => HttpResponse.json(emptyProfile)))
  open('/users/ada_dev')

  expect(await screen.findByText('@ada_dev hasn’t added any details yet.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Edit profile' })).toBeVisible()
})

it('does not offer a retry for a public profile that does not exist', async () => {
  server.use(http.get('*/api/users/nobody', () => new HttpResponse(null, { status: 404 })))
  open('/users/nobody', null)

  expect(await screen.findByRole('alert')).toHaveTextContent('Profile not found')
  expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
})

it('retries when a public profile cannot be loaded', async () => {
  server.use(
    http.get('*/api/users/ada_dev', () => new HttpResponse(null, { status: 500 }), { once: true }),
    http.get('*/api/users/ada_dev', () => HttpResponse.json(fullProfile)),
  )
  open('/users/ada_dev', null)

  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeVisible()
})
