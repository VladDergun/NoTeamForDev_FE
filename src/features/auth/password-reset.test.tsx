import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { SessionContext } from '@/app/session'
import { createSession, type CurrentUser } from '@/shared/api/client'
import { ForgotPassword } from './ForgotPassword'
import { ResetPassword } from './ResetPassword'

const user: CurrentUser = {
  id: '1',
  email: 'ada@example.test',
  username: 'ada_dev',
  role: 'user',
  onboardingStep: 'Completed',
}
const password = 'NewExample456'
const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function open(path: string, current: CurrentUser | null = null) {
  const logout = vi.fn(async () => undefined)
  const router = createMemoryRouter(
    [
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/login', element: <p>Sign in page</p> },
    ],
    { initialEntries: [path] },
  )

  render(
    <SessionContext.Provider value={{ ...createSession(vi.fn()), user: current, logout }}>
      <RouterProvider router={router} />
    </SessionContext.Provider>,
  )
  return { logout, router }
}

async function submitPassword(value = password, confirm = value) {
  await userEvent.type(screen.getByLabelText('New password'), value)
  await userEvent.type(screen.getByLabelText('Confirm new password'), confirm)
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
}

it('requests a link without confirming that the account exists', async () => {
  let body: unknown
  server.use(
    http.post('*/api/auth/forgot-password', async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 202 })
    }),
  )
  open('/forgot-password')

  await userEvent.type(screen.getByLabelText('Email'), ' ada@example.test {Enter}')

  expect(await screen.findByRole('status')).toHaveTextContent(
    'If ada@example.test belongs to a verified account',
  )
  expect(body).toEqual({ email: 'ada@example.test' })
})

it('does not claim success when the link request fails', async () => {
  server.use(http.post('*/api/auth/forgot-password', () => HttpResponse.error()))
  open('/forgot-password')

  await userEvent.type(screen.getByLabelText('Email'), 'ada@example.test{Enter}')

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not request a reset link')
})

it('changes the password with the token from the link', async () => {
  let body: unknown
  server.use(
    http.post('*/api/auth/reset-password', async ({ request }) => {
      body = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const { logout, router } = open('/reset-password?token=example-link')

  await submitPassword()

  expect(await screen.findByText('Sign in page')).toBeVisible()
  expect(body).toEqual({ token: 'example-link', newPassword: password })
  expect(router.state.location.state).toEqual({ passwordReset: true })
  expect(logout).not.toHaveBeenCalled()
})

it('signs out a signed-in user after the reset', async () => {
  server.use(http.post('*/api/auth/reset-password', () => new HttpResponse(null, { status: 204 })))
  const { logout } = open('/reset-password?token=example-link', user)

  await submitPassword()

  expect(await screen.findByText('Sign in page')).toBeVisible()
  expect(logout).toHaveBeenCalledOnce()
})

it('checks the password before using the link', async () => {
  open('/reset-password?token=example-link')

  await submitPassword('short', 'different')

  // An unhandled request would fail the test, so reaching these messages proves nothing was sent.
  expect(await screen.findByText('Use at least 12 characters.')).toBeVisible()
})

it('rejects passwords that do not match', async () => {
  open('/reset-password?token=example-link')

  await submitPassword(password, password + '7')

  expect(await screen.findByText('Passwords do not match.')).toBeVisible()
})

it('keeps the form open when the server rejects only the password', async () => {
  server.use(
    http.post('*/api/auth/reset-password', () =>
      HttpResponse.json({ errors: { NewPassword: ['Password is too common.'] } }, { status: 400 }),
    ),
  )
  open('/reset-password?token=example-link')

  await submitPassword()

  expect(await screen.findByRole('alert')).toHaveTextContent('Password is too common.')
  expect(screen.getByLabelText('New password')).toHaveValue(password)
})

it.each([
  ['expired', () => new HttpResponse('Invalid or expired password reset token.', { status: 400 })],
  [
    'malformed',
    () =>
      HttpResponse.json({ errors: { Token: ['Token has an invalid format.'] } }, { status: 400 }),
  ],
])('offers a new link when the current one is %s', async (_, respond) => {
  server.use(http.post('*/api/auth/reset-password', respond))
  open('/reset-password?token=example-link')

  await submitPassword()

  expect(await screen.findByRole('link', { name: 'Get a new reset link' })).toHaveAttribute(
    'href',
    '/forgot-password',
  )
})

it('offers a new link when the address has no token', () => {
  open('/reset-password')

  expect(screen.getByRole('link', { name: 'Get a new reset link' })).toBeVisible()
  expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
})
