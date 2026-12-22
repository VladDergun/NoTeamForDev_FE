import { test, expect, type Page } from '@playwright/test'
import type { components } from '../src/shared/api/schema.js'

type Schemas = components['schemas']
type Project = Schemas['ProjectResponseDto']
type WorkField = Schemas['WorkFieldResponseDto']

const conflict = (detail: string) => ({ status: 409, json: { status: 409, detail } })
const stale = conflict('The resource was changed by someone else. Reload it and try again.')
const duplicate = conflict('A resource with the same unique value already exists.')
const assigned = conflict('A work field is assigned to a project or is no longer available.')

function workField(id: string, name: string): WorkField {
  return {
    id,
    name,
    description: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: null,
    rowVersion: 1,
  }
}

/** Signs in and answers the admin API from memory, with the server's version and name checks. */
async function signIn(page: Page, role: Schemas['CurrentUserResponseDto']['role'] = 'admin') {
  const db = { projects: [] as Project[], workFields: [workField('web', 'Web')] }

  await page.route('**/api/auth/refresh', (route) =>
    route.fulfill({ json: { accessToken: 'test-session' } }),
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        id: '1',
        email: 'dev@example.test',
        username: 'dev',
        role,
        onboardingStep: 'Completed',
      },
    }),
  )

  await page.route(/\/api\/projects(\?|$)/, (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const project = {
        ...toProject(request.postDataJSON()),
        id: 'p' + (db.projects.length + 1),
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: null,
        deactivatedAt: '2026-01-01T00:00:00Z',
        rowVersion: 1,
      }
      db.projects.push(project)
      return route.fulfill({ status: 201, json: project })
    }

    const active = new URL(request.url()).searchParams.get('IsActive') === 'true'
    const items = db.projects.filter((project) => (project.deactivatedAt === null) === active)
    return route.fulfill({ json: { items, totalCount: items.length, page: 1, pageSize: 12 } })
  })

  await page.route(/\/api\/projects\/(activate\/|deactivate\/)?p\d+/, (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const project = db.projects.find(({ id }) => url.pathname.endsWith('/' + id))
    if (!project) return route.fulfill({ status: 404 })
    if (request.method() === 'GET') return route.fulfill({ json: project })

    const body = request.method() === 'PUT' ? request.postDataJSON() : undefined
    const version = body?.rowVersion ?? url.searchParams.get('rowVersion')
    if (Number(version) !== project.rowVersion) return route.fulfill(stale)

    if (request.method() === 'DELETE') {
      db.projects = db.projects.filter((other) => other !== project)
      return route.fulfill({ status: 204 })
    }

    if (body) Object.assign(project, toProject(body))
    else project.deactivatedAt = url.pathname.includes('/activate/') ? null : '2026-01-02T00:00:00Z'
    project.rowVersion = Number(project.rowVersion) + 1
    return route.fulfill({ json: project })
  })

  await page.route(/\/api\/work-fields/, (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const id = url.pathname.split('/').at(-1)
    const current = db.workFields.find((field) => field.id === id)

    if (request.method() === 'GET') return route.fulfill({ json: current ?? db.workFields })
    if (request.method() === 'DELETE') {
      const used = db.projects.some((project) => project.workFields.some((f) => f.id === id))
      if (used) return route.fulfill(assigned)

      db.workFields = db.workFields.filter((field) => field !== current)
      return route.fulfill({ status: 204 })
    }

    const { name, description } = request.postDataJSON()
    if (db.workFields.some((field) => field !== current && field.name === name)) {
      return route.fulfill(duplicate)
    }

    const saved = Object.assign(current ?? workField(name.toLowerCase(), name), {
      name,
      description: description || null,
    })
    if (!current) db.workFields.push(saved)
    return route.fulfill({ json: saved })
  })

  function toProject(input: Schemas['CreateProjectRequestDto']) {
    const { name, shortDescription, fullDescription, tags, workFieldIds } = input
    const workFields = db.workFields.filter((field) => workFieldIds.includes(field.id))
    return { name, shortDescription, fullDescription, tags: tags ?? [], workFields }
  }

  return db
}

const confirm = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name }).click()

test('creates, publishes, unpublishes and deletes a project', async ({ page }) => {
  await signIn(page)
  await page.goto('/projects')
  await page.getByRole('link', { name: 'Admin' }).click()
  await expect(page.getByText('No drafts yet')).toBeVisible()

  await page.getByRole('link', { name: 'New project' }).click()
  await page.getByLabel('Name', { exact: true }).fill('ab')
  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page.getByText('Use at least 3 characters.')).toBeVisible()
  await expect(page.getByText('Choose at least one work field.')).toBeVisible()

  await page.getByLabel('Name', { exact: true }).fill('Garden planner')
  await page.getByLabel('Short description').fill('Coordinate volunteer shifts.')
  await page
    .getByRole('textbox', { name: 'Text', exact: true })
    .fill('Bring **gloves**.\n\n<script>alert(1)</script>')
  await page.getByRole('button', { name: 'Add header' }).click()
  await page.getByRole('textbox', { name: 'Header', exact: true }).fill('Help wanted')
  await page.getByRole('button', { name: 'Move Header block 2 up' }).click()
  await page.getByRole('button', { name: 'Add code' }).click()
  await page.getByRole('textbox', { name: 'Code', exact: true }).fill('npm start')

  await page.getByRole('button', { name: 'Remove Code block 3' }).click()
  await expect(page.getByRole('group', { name: 'Code block 3' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('textbox', { name: 'Code', exact: true })).toHaveValue('npm start')
  await page.getByLabel('Tags').fill('React, PostgreSQL')
  await page.getByLabel('Web').check()

  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByRole('heading', { name: 'Help wanted' })).toBeVisible()
  await expect(page.locator('form script')).toHaveCount(0)

  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page).toHaveURL(/\/admin\/projects\/p1\/edit$/)

  await page.getByRole('button', { name: 'Publish' }).click()
  await confirm(page, 'Publish')
  await expect(page.getByRole('heading', { name: 'Published', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Back to projects' }).click()
  await page.getByRole('link', { name: 'Published' }).click()
  await page.getByRole('link', { name: 'Edit Garden planner' }).click()

  await page.getByRole('button', { name: 'Unpublish' }).click()
  await confirm(page, 'Unpublish')
  await expect(page.getByRole('heading', { name: 'Draft', exact: true })).toBeVisible()

  // Escape answers no, and the focus returns to where it was.
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete' })).toBeFocused()

  await page.getByRole('button', { name: 'Delete' }).click()
  await confirm(page, 'Delete')
  await expect(page.getByText('No drafts yet')).toBeVisible()
})

test('keeps typed text when a project was changed elsewhere', async ({ page }) => {
  const db = await signIn(page)
  db.projects.push({
    id: 'p1',
    name: 'Garden planner',
    shortDescription: 'Coordinate volunteer shifts.',
    fullDescription: [{ type: 'Text', text: 'Help wanted' }],
    tags: ['React'],
    workFields: [{ id: 'web', name: 'Web' }],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: null,
    deactivatedAt: '2026-01-01T00:00:00Z',
    rowVersion: 1,
  })
  await page.goto('/admin/projects/p1/edit')
  const name = page.getByLabel('Name', { exact: true })
  await name.fill('My name')

  Object.assign(db.projects[0], { name: 'Their name', rowVersion: 7 })
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('This project was changed elsewhere')).toBeVisible()
  await expect(name).toHaveValue('My name')

  await page.getByRole('button', { name: 'Keep my text' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Project saved')).toBeVisible()
  expect(db.projects[0]).toMatchObject({ name: 'My name', rowVersion: 8 })
})

test('manages work fields and explains conflicts', async ({ page }) => {
  const db = await signIn(page)
  await page.goto('/admin/projects')
  await page.getByRole('link', { name: 'Work fields' }).click()

  await page.getByRole('button', { name: 'New work field' }).click()
  await page.getByLabel('Name').fill('Web')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByText('Another work field already has this name.')).toBeVisible()
  await expect(page.getByLabel('Name')).toHaveValue('Web')

  await page.getByLabel('Name').fill('Mobile')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('heading', { name: 'Mobile' })).toBeVisible()

  await page.getByRole('button', { name: 'Edit Mobile' }).click()
  await page.getByLabel('Description').fill('Phone and tablet apps')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Phone and tablet apps')).toBeVisible()

  db.projects.push({ id: 'p1', workFields: [{ id: 'web', name: 'Web' }] } as Project)
  await page.getByRole('button', { name: 'Delete Web' }).click()
  await confirm(page, 'Delete')
  await expect(page.getByText('At least one project uses this work field.')).toBeVisible()
  await confirm(page, 'Cancel')

  await page.getByRole('button', { name: 'Delete Mobile' }).click()
  await confirm(page, 'Delete')
  await expect(page.getByRole('heading', { name: 'Mobile' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Web' })).toBeVisible()
})

test('keeps other accounts out of the admin pages', async ({ page }) => {
  await signIn(page, 'user')

  for (const path of ['', '/projects', '/projects/new', '/projects/p1/edit', '/work-fields']) {
    await page.goto('/admin' + path)
    await expect(page).toHaveURL(/\/projects$/)
    await expect(page.getByRole('heading', { name: 'Find your next project' })).toBeVisible()
  }
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0)
})

test('returns to the requested admin page after signing in', async ({ page }) => {
  await signIn(page)
  await page.route('**/api/auth/refresh', (route) => route.fulfill({ status: 401 }))
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ json: { accessToken: 'test-session' } }),
  )

  await page.goto('/admin/work-fields')
  await page.getByLabel('Email').fill('dev@example.test')
  await page.getByLabel('Password').fill('example')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Work fields' })).toBeVisible()
})
