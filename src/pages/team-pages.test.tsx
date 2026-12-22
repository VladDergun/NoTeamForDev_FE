import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { Guard, OnboardedOnly } from '@/app/RouteViews'
import { SessionContext } from '@/app/session'
import type { Team, TeamListItem } from '@/features/teams/team'
import { createSession, type CurrentUser } from '@/shared/api/client'
import { LobbyPage } from './LobbyPage'
import { TeamPage } from './TeamPage'

const ada: CurrentUser = {
  id: 'ada',
  email: 'ada@example.test',
  username: 'ada_dev',
  role: 'user',
  onboardingStep: 'Completed',
}
const grace: CurrentUser = { ...ada, id: 'grace', username: 'grace' }
const linus: CurrentUser = { ...ada, id: 'linus', username: 'linus' }

const joinedAt = '2026-01-01T00:00:00Z'
const saved: Team = {
  id: 't1',
  projectId: 'p1',
  projectName: 'Garden planner',
  name: 'Green Thumbs',
  description: 'We build the shift calendar.',
  maxMembers: 3,
  isOpen: true,
  members: [
    { userId: 'ada', username: 'ada_dev', isLeader: true, roleId: null, joinedAt },
    { userId: 'grace', username: 'grace', isLeader: false, roleId: 'r1', joinedAt },
  ],
  roles: [
    { id: 'r1', name: 'Backend dev' },
    { id: 'r2', name: 'Designer' },
  ],
  createdAt: joinedAt,
  updatedAt: null,
  rowVersion: 1,
}

const item = (id: string, name: string, changes: Partial<TeamListItem> = {}): TeamListItem => ({
  id,
  name,
  description: 'We meet every evening.',
  leaderUsername: 'ada_dev',
  memberCount: 2,
  maxMembers: 3,
  isOpen: true,
  createdAt: joinedAt,
  ...changes,
})

// What the server has now. Handlers read these, so a test can change them "elsewhere".
let team: Team
let lobby: { items: TeamListItem[]; myTeam: TeamListItem | null }

const refuse = (status: number, code: string, detail: string) =>
  HttpResponse.json({ status, code, detail }, { status })

const server = setupServer(
  http.get('*/api/projects/p1', () => HttpResponse.json({ id: 'p1', name: 'Garden planner' })),
  http.get('*/api/projects/p1/teams', () =>
    HttpResponse.json({ ...lobby, totalCount: lobby.items.length, page: 1, pageSize: 12 }),
  ),
  http.get('*/api/teams/t1', () => HttpResponse.json(team)),
)

beforeAll(() => server.listen())
beforeEach(() => {
  team = saved
  lobby = { items: [item('t1', 'Green Thumbs')], myTeam: null }
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function open(path: string, user: CurrentUser | null) {
  const router = createMemoryRouter(
    [
      {
        element: <Guard />,
        children: [
          {
            element: <OnboardedOnly />,
            children: [
              { path: '/projects/:id/teams', element: <LobbyPage /> },
              { path: '/teams/:id', element: <TeamPage /> },
            ],
          },
        ],
      },
      { path: '/login', element: <p>Login page</p> },
    ],
    { initialEntries: [path] },
  )
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queries}>
      <SessionContext.Provider value={{ ...createSession(vi.fn()), user }}>
        <RouterProvider router={router} />
        <Toaster />
      </SessionContext.Provider>
    </QueryClientProvider>,
  )

  return router
}

const button = (name: string) => screen.findByRole('button', { name })
const click = async (name: string) => userEvent.click(await button(name))
const confirm = async (name: string) =>
  userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name }))

it.each(['/projects/p1/teams', '/teams/t1'])('sends visitors of %s to sign in', async (path) => {
  const router = open(path, null)

  expect(await screen.findByText('Login page')).toBeVisible()
  expect(router.state.location.state).toEqual({ from: path })
})

it('explains that teams need a finished profile setup', async () => {
  open('/projects/p1/teams', { ...ada, onboardingStep: 'GeneralInfo' })

  expect(await screen.findByRole('link', { name: 'Continue setup' })).toHaveAttribute(
    'href',
    '/onboarding',
  )
})

it('offers to join only teams that have a free place and are open', async () => {
  lobby.items = [
    item('t1', 'Green Thumbs'),
    item('t2', 'Night Shift', { memberCount: 3 }),
    item('t3', 'Bed Heads', { isOpen: false }),
  ]
  open('/projects/p1/teams', linus)

  expect(await button('Join Green Thumbs')).toBeEnabled()
  expect(screen.getAllByRole('button', { name: /^Join/ })).toHaveLength(1)
  expect(screen.getByText('Full')).toBeVisible()
  expect(screen.getByText('Closed')).toBeVisible()
})

it('shows only the way to their own team to someone who already has one', async () => {
  lobby.myTeam = item('t9', 'Compost Club')
  open('/projects/p1/teams', linus)

  expect(await screen.findByRole('link', { name: 'Open team' })).toHaveAttribute(
    'href',
    '/teams/t9',
  )
  expect(screen.queryByRole('button', { name: /^Join/ })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Create team' })).not.toBeInTheDocument()
})

it('explains a lost race for the last place and refreshes the lobby', async () => {
  server.use(
    http.post('*/api/teams/t1/members', () => {
      lobby = { items: [item('t1', 'Green Thumbs', { memberCount: 3 })], myTeam: null }
      return refuse(409, 'team_full', 'This team has no free places left.')
    }),
  )
  open('/projects/p1/teams', linus)

  await click('Join Green Thumbs')

  expect(await screen.findByText('This team has no free places left.')).toBeVisible()
  expect(await screen.findByText('3 of 3 members')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Join Green Thumbs' })).not.toBeInTheDocument()
})

it('creates a team after fixing invalid settings', async () => {
  let body: unknown
  server.use(
    http.post('*/api/projects/p1/teams', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json(team, { status: 201 })
    }),
  )
  const router = open('/projects/p1/teams', ada)

  await click('Create team')
  await userEvent.type(await screen.findByLabelText('Team name'), 'Green Thumbs')
  await userEvent.type(screen.getByLabelText('Description'), 'We build the shift calendar.')
  const size = screen.getByLabelText('Maximum members')
  await userEvent.clear(size)
  await click('Create team')

  expect(await screen.findByText('Enter a whole number from 2 to 20.')).toBeVisible()
  expect(body).toBeUndefined()

  await userEvent.type(size, '3')
  await click('Create team')

  await waitFor(() => expect(router.state.location.pathname).toBe('/teams/t1'))
  expect(body).toEqual({
    name: 'Green Thumbs',
    description: 'We build the shift calendar.',
    maxMembers: 3,
    isOpen: true,
  })
})

it('keeps the typed text when the team name is taken', async () => {
  server.use(
    http.post('*/api/projects/p1/teams', () =>
      HttpResponse.json(
        { status: 409, detail: 'A resource with the same unique value already exists.' },
        { status: 409 },
      ),
    ),
  )
  open('/projects/p1/teams', ada)

  await click('Create team')
  await userEvent.type(await screen.findByLabelText('Team name'), 'Green Thumbs')
  await userEvent.type(screen.getByLabelText('Description'), 'We build the shift calendar.')
  await click('Create team')

  expect(await screen.findByText('Another team already has this name.')).toBeVisible()
  expect(screen.getByLabelText('Team name')).toHaveValue('Green Thumbs')
})

it('shows members and roles without controls to a member', async () => {
  open('/teams/t1', grace)

  const members = await screen.findByRole('region', { name: 'Members' })
  expect(within(members).getByText('Team leader')).toBeVisible()
  expect(within(members).getByText('Backend dev')).toBeVisible()
  expect(within(members).queryByRole('combobox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Add role' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Leave team' })).toBeEnabled()
})

it('lets the leader assign a role and take it away', async () => {
  const sent: unknown[] = []
  server.use(
    http.put('*/api/teams/t1/members/grace/role', async ({ request }) => {
      const { roleId } = (await request.json()) as { roleId: string | null }
      sent.push(roleId)
      team = { ...team, members: [team.members[0], { ...team.members[1], roleId }] }
      return HttpResponse.json(team)
    }),
  )
  open('/teams/t1', ada)
  const role = await screen.findByRole('combobox', { name: 'Role of grace' })
  expect(role).toHaveDisplayValue('Backend dev')

  await userEvent.selectOptions(role, 'Designer')
  await waitFor(() => expect(role).toBeEnabled())
  expect(role).toHaveDisplayValue('Designer')

  await userEvent.selectOptions(role, 'No role yet')
  await waitFor(() => expect(role).toBeEnabled())
  expect(role).toHaveDisplayValue('No role yet')
  expect(sent).toEqual(['r2', null])
})

it('adds a role, and keeps a taken name so it can be corrected', async () => {
  server.use(
    http.post('*/api/teams/t1/roles', async ({ request }) => {
      const { name } = (await request.json()) as { name: string }
      if (team.roles.some((role) => role.name === name)) {
        return HttpResponse.json(
          { status: 409, detail: 'A resource with the same unique value already exists.' },
          { status: 409 },
        )
      }
      team = { ...team, roles: [...team.roles, { id: 'r3', name }] }
      return HttpResponse.json(team)
    }),
  )
  open('/teams/t1', ada)
  const input = await screen.findByLabelText('New role')

  await userEvent.type(input, 'Designer')
  await click('Add role')
  expect(await screen.findByText('This team already has a role with this name.')).toBeVisible()
  expect(input).toHaveValue('Designer')

  await userEvent.clear(input)
  await userEvent.type(input, 'Tester')
  await click('Add role')
  expect(await button('Rename Tester')).toBeVisible()
  expect(input).toHaveValue('')
})

it('hands the team over and takes the controls away', async () => {
  server.use(
    http.put('*/api/teams/t1/leader', async ({ request }) => {
      expect(await request.json()).toEqual({ userId: 'grace' })
      const [first, second] = team.members
      team = {
        ...team,
        members: [
          { ...second, isLeader: true, roleId: null },
          { ...first, isLeader: false },
        ],
      }
      return HttpResponse.json(team)
    }),
  )
  open('/teams/t1', ada)

  await click('Make grace the leader')
  await confirm('Make leader')

  expect(await button('Leave team')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Settings' })).not.toBeInTheDocument()
})

it('explains why a limit below the number of members is refused', async () => {
  server.use(
    http.put('*/api/teams/t1', () =>
      HttpResponse.json(
        { status: 400, errors: { MaxMembers: ['The team already has 3 members.'] } },
        { status: 400 },
      ),
    ),
  )
  open('/teams/t1', ada)

  await click('Settings')
  const size = await screen.findByLabelText('Maximum members')
  await userEvent.clear(size)
  await userEvent.type(size, '2')
  await click('Save')

  expect(await screen.findByText('The team already has 3 members.')).toBeVisible()
  expect(size).toHaveValue(2)
})

it('keeps typed settings when the team was changed elsewhere', async () => {
  const versions: unknown[] = []
  server.use(
    http.put('*/api/teams/t1', async ({ request }) => {
      const body = (await request.json()) as Team
      versions.push(body.rowVersion)
      if (body.rowVersion !== team.rowVersion) {
        return HttpResponse.json(
          {
            status: 409,
            detail: 'The resource was changed by someone else. Reload it and try again.',
          },
          { status: 409 },
        )
      }
      team = { ...team, name: body.name, rowVersion: 3 }
      return HttpResponse.json(team)
    }),
  )
  open('/teams/t1', ada)
  await click('Settings')
  const name = await screen.findByLabelText('Team name')
  await userEvent.clear(name)
  await userEvent.type(name, 'Bed Heads')
  team = { ...team, description: 'Changed in another tab.', rowVersion: 2 }

  await click('Save')
  await click('Keep my text')
  expect(name).toHaveValue('Bed Heads')
  await waitFor(async () => expect(await button('Save')).toBeEnabled())
  await click('Save')

  expect(await screen.findByRole('heading', { name: 'Bed Heads' })).toBeVisible()
  expect(versions).toEqual([1, 2])
})

it('returns to the lobby after leaving', async () => {
  server.use(
    http.delete('*/api/teams/t1/members/me', () => new HttpResponse(null, { status: 204 })),
  )
  const router = open('/teams/t1', grace)

  await click('Leave team')
  await confirm('Leave')

  await waitFor(() => expect(router.state.location.pathname).toBe('/projects/p1/teams'))
})

it('says that a missing or hidden team is not available', async () => {
  server.use(
    http.get('*/api/teams/t1', () =>
      refuse(404, 'team_not_found', 'This team or project is not available.'),
    ),
  )
  open('/teams/t1', ada)

  expect(await screen.findByText('This team or project is not available.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument()
})
