import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createSession, type CurrentUser } from './client'

const me: CurrentUser = {
  id: '123',
  username: null,
  email: 'dev@example.test',
  role: 'user',
  onboardingStep: 'Username',
}

const server = setupServer(
  http.get('*/api/auth/me', () => HttpResponse.json(me)),
  http.post('*/api/auth/login', () => HttpResponse.json({ accessToken: 'old' })),
  http.post('*/api/auth/logout', () => new HttpResponse(null, { status: 204 })),
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

it('shares a refresh and replays concurrent requests once', async () => {
  const change = vi.fn()
  let rotations = 0
  let requests = 0

  server.use(
    http.post('*/api/auth/refresh', () => {
      rotations++
      return HttpResponse.json({ accessToken: 'new' })
    }),
    http.get('*/api/work-fields', ({ request }) => {
      requests++
      return request.headers.get('authorization') === 'Bearer new'
        ? HttpResponse.json([])
        : new HttpResponse(null, { status: 401 })
    }),
  )
  const session = createSession(change)
  await session.login({ email: me.email, password: 'test' })

  const results = await Promise.all([
    session.api.GET('/api/work-fields'),
    session.api.GET('/api/work-fields'),
  ])

  expect(results.map((result) => result.response.status)).toEqual([200, 200])
  expect(rotations).toBe(1)
  expect(requests).toBe(4)
  expect(change).toHaveBeenLastCalledWith(me)
})

it('returns to public access when the refresh cookie is missing', async () => {
  server.use(http.post('*/api/auth/refresh', () => new HttpResponse(null, { status: 401 })))
  const change = vi.fn()

  await createSession(change).refresh()
  expect(change).toHaveBeenCalledWith(null)
})

it('drops the access token on logout', async () => {
  const session = createSession(vi.fn())
  await session.login({ email: me.email, password: 'test' })

  await session.logout()

  server.use(
    http.get('*/api/work-fields', ({ request }) =>
      HttpResponse.json(request.headers.has('authorization')),
    ),
  )

  expect((await session.api.GET('/api/work-fields')).data).toBe(false)
})
