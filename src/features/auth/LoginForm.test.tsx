import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { SessionContext } from '@/app/session'
import { createSession } from '@/shared/api/client'
import { LoginForm } from './LoginForm'

it('validates credentials before sending a login request', async () => {
  const login = vi.fn()
  const user = userEvent.setup()

  render(
    <SessionContext.Provider value={{ ...createSession(vi.fn()), user: null, login }}>
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    </SessionContext.Provider>,
  )

  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByText('Enter a valid email address.')).toBeVisible()
  expect(login).not.toHaveBeenCalled()

  await user.type(screen.getByLabelText('Email'), 'dev@example.test')
  await user.type(screen.getByLabelText('Password'), 'example')

  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(login).toHaveBeenCalledWith({ email: 'dev@example.test', password: 'example' })
})
