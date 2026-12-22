import { test, expect, type Page } from '@playwright/test'
import type { components } from '../src/shared/api/schema.js'

type Schemas = components['schemas']
type Team = Schemas['TeamResponseDto']

const now = '2026-01-01T00:00:00Z'
const refuse = (status: number, code: string, detail: string) => ({
  status,
  json: { status, code, detail },
})

/** Signs in as ada after the login form is sent, and answers the team API from memory. */
async function mockApi(page: Page, teams: Team[]) {
  await page.route('**/api/auth/refresh', (route) => route.fulfill({ status: 401 }))
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ json: { accessToken: 'test-session' } }),
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        id: 'ada',
        email: 'ada@example.test',
        username: 'ada_dev',
        role: 'user',
        onboardingStep: 'Completed',
      },
    }),
  )
  await page.route('**/api/projects/p1', (route) =>
    route.fulfill({
      json: {
        id: 'p1',
        name: 'Garden planner',
        shortDescription: 'Coordinate volunteer shifts.',
        fullDescription: [{ type: 'Text', text: 'Choose a garden.', language: null }],
        tags: [],
        workFields: [],
        createdAt: now,
        updatedAt: null,
        deactivatedAt: null,
        rowVersion: 1,
      },
    }),
  )

  await page.route(/\/api\/projects\/p1\/teams/, (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const team: Team = {
        ...request.postDataJSON(),
        id: 't' + (teams.length + 1),
        projectId: 'p1',
        projectName: 'Garden planner',
        members: [member('ada', true)],
        roles: [],
        createdAt: now,
        updatedAt: null,
        rowVersion: 1,
      }
      teams.push(team)
      return route.fulfill({ status: 201, json: team })
    }

    const mine = teams.find((team) => team.members.some(({ userId }) => userId === 'ada'))
    return route.fulfill({
      json: {
        items: teams.map(toListItem),
        myTeam: mine ? toListItem(mine) : null,
        totalCount: teams.length,
        page: 1,
        pageSize: 12,
      },
    })
  })

  await page.route(/\/api\/teams\//, (route) => {
    const request = route.request()
    const [id, collection, itemId] = new URL(request.url()).pathname.split('/').slice(3)
    const team = teams.find((other) => other.id === id)
    if (!team) return route.fulfill(refuse(404, 'team_not_found', 'This team is not available.'))

    switch (request.method() + ' ' + (collection ?? '')) {
      case 'DELETE ':
        teams.splice(teams.indexOf(team), 1)
        return route.fulfill({ status: 204 })
      case 'POST members':
        if (team.members.length >= Number(team.maxMembers)) {
          return route.fulfill(refuse(409, 'team_full', 'This team has no free places left.'))
        }
        team.members.push(member('ada', false))
        break
      case 'DELETE members':
        team.members = team.members.filter(({ userId }) => userId !== 'ada')
        return route.fulfill({ status: 204 })
      case 'PUT members':
        team.members.find(({ userId }) => userId === itemId)!.roleId = request.postDataJSON().roleId
        break
      case 'POST roles':
        team.roles.push({ id: 'r' + (team.roles.length + 1), name: request.postDataJSON().name })
        break
    }

    return route.fulfill({ json: team })
  })
}

function member(userId: string, isLeader: boolean) {
  const username = userId === 'ada' ? 'ada_dev' : userId
  return { userId, username, isLeader, roleId: null, joinedAt: now }
}

function toListItem(team: Team): Schemas['TeamListItemResponseDto'] {
  const { id, name, description, maxMembers, isOpen, createdAt, members } = team
  const leaderUsername = members.find(({ isLeader }) => isLeader)!.username
  const memberCount = members.length
  return { id, name, description, maxMembers, isOpen, createdAt, leaderUsername, memberCount }
}

const confirm = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name }).click()

test('a visitor signs in on the way to the lobby, creates a team and sets it up', async ({
  page,
}) => {
  const teams: Team[] = []
  await mockApi(page, teams)
  await page.goto('/projects/p1')

  await page.getByRole('link', { name: 'Find a team' }).click()
  await page.getByLabel('Email').fill('ada@example.test')
  await page.getByLabel('Password').fill('ValidPass123')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/projects/p1/teams')
  await expect(page.getByText('No teams yet')).toBeVisible()

  await page.getByRole('button', { name: 'Create team' }).click()
  await page.getByLabel('Team name').fill('Green Thumbs')
  await page.getByLabel('Description').fill('We build the shift calendar.')
  await page.getByLabel('Maximum members').fill('3')
  await page.getByRole('button', { name: 'Create team' }).click()
  await expect(page).toHaveURL('/teams/t1')
  await expect(page.getByText('1 of 3 members')).toBeVisible()

  await page.getByLabel('New role').fill('Designer')
  await page.getByRole('button', { name: 'Add role' }).click()
  await expect(page.getByRole('button', { name: 'Rename Designer' })).toBeVisible()

  // Someone joins from another browser.
  teams[0].members.push(member('grace', false))
  await page.reload()
  await page.getByLabel('Email').fill('ada@example.test')
  await page.getByLabel('Password').fill('ValidPass123')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()
  await page.getByLabel('Role of grace').selectOption('Designer')
  await expect(page.getByLabel('Role of grace')).toBeEnabled()
  expect(teams[0].members[1].roleId).toBe('r1')

  await page.getByRole('button', { name: 'Delete team' }).click()
  await confirm(page, 'Delete')
  await expect(page).toHaveURL('/projects/p1/teams')
  await expect(page.getByText('No teams yet')).toBeVisible()
})

test('joins a team with a free place and leaves it again', async ({ page }) => {
  const team = (id: string, name: string, maxMembers: number): Team => ({
    id,
    projectId: 'p1',
    projectName: 'Garden planner',
    name,
    description: 'We meet every evening.',
    maxMembers,
    isOpen: true,
    members: [member('grace-' + id, true), member('linus-' + id, false)],
    roles: [],
    createdAt: now,
    updatedAt: null,
    rowVersion: 1,
  })
  await mockApi(page, [team('t1', 'Green Thumbs', 4), team('t2', 'Night Shift', 2)])
  await page.goto('/projects/p1/teams')
  await page.getByLabel('Email').fill('ada@example.test')
  await page.getByLabel('Password').fill('ValidPass123')
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByText('Full')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Join Night Shift' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Join Green Thumbs' }).click()

  await expect(page).toHaveURL('/teams/t1')
  await expect(page.getByText('3 of 4 members')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Leave team' }).click()
  await confirm(page, 'Leave')
  await expect(page).toHaveURL('/projects/p1/teams')
  await expect(page.getByRole('button', { name: 'Join Green Thumbs' })).toBeVisible()
})
