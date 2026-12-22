import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { Guard } from '@/app/RouteViews'
import { SessionContext } from '@/app/session'
import type { Project } from '@/features/projects/project'
import type { WorkField } from '@/features/work-fields/work-field'
import { createSession, type CurrentUser } from '@/shared/api/client'
import { AdminProjectsPage } from './AdminProjectsPage'
import { EditProjectPage, NewProjectPage } from './ProjectFormPages'
import { WorkFieldsPage } from './WorkFieldsPage'

const admin: CurrentUser = {
  id: '1',
  email: 'ada@example.test',
  username: 'ada_dev',
  role: 'admin',
  onboardingStep: 'Completed',
}

const web: WorkField = {
  id: 'web',
  name: 'Web',
  description: 'Browser apps',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: null,
  rowVersion: 1,
}
const data: WorkField = { ...web, id: 'data', name: 'Data', description: null, rowVersion: 2 }

const draft: Project = {
  id: 'p1',
  name: 'Garden planner',
  shortDescription: 'Coordinate volunteer shifts.',
  fullDescription: [
    { type: 'Header', text: 'Help wanted', language: null },
    { type: 'Text', text: 'Choose a garden.', language: null },
  ],
  tags: ['React', 'C#'],
  workFields: [{ id: 'web', name: 'Web' }],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: null,
  deactivatedAt: '2026-01-01T00:00:00Z',
  rowVersion: 10,
}

// What the server has now. Handlers read these, so a test can change them "elsewhere".
let project: Project
let workFields: WorkField[]

const server = setupServer(
  http.get('*/api/projects', () =>
    HttpResponse.json({ items: [project], totalCount: 1, page: 1, pageSize: 12 }),
  ),
  http.get('*/api/projects/p1', () => HttpResponse.json(project)),
  http.get('*/api/work-fields', () => HttpResponse.json(workFields)),
  http.get('*/api/work-fields/:id', ({ params }) =>
    HttpResponse.json(workFields.find((field) => field.id === params.id)),
  ),
)

const stale = 'The resource was changed by someone else. Reload it and try again.'
const duplicate = 'A resource with the same unique value already exists.'
const assigned = 'A work field is assigned to a project or is no longer available.'
const conflict = (detail: string) => HttpResponse.json({ status: 409, detail }, { status: 409 })

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  project = draft
  workFields = [data, web]
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function open(path: string, user: CurrentUser | null = admin) {
  const router = createMemoryRouter(
    [
      {
        element: <Guard admin />,
        children: [
          { path: '/admin/projects', element: <AdminProjectsPage /> },
          { path: '/admin/projects/new', element: <NewProjectPage /> },
          { path: '/admin/projects/:id/edit', element: <EditProjectPage /> },
          { path: '/admin/work-fields', element: <WorkFieldsPage /> },
        ],
      },
      { path: '/projects', element: <p>Public projects</p> },
      { path: '/login', element: <p>Login page</p> },
    ],
    { initialEntries: [path] },
  )
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queries}>
      <SessionContext.Provider value={{ ...createSession(vi.fn()), user }}>
        <RouterProvider router={router} />
      </SessionContext.Provider>
    </QueryClientProvider>,
  )

  return router
}

const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))

/** Answers the open confirmation, as opposed to the button that opened it. */
const confirm = (name: string) =>
  userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))

async function retype(label: string, text: string) {
  const input = await screen.findByLabelText(label)
  await userEvent.clear(input)
  await userEvent.type(input, text)
}

it.each([
  '/admin/projects',
  '/admin/projects/new',
  '/admin/projects/p1/edit',
  '/admin/work-fields',
])('keeps everyone but the admin out of %s', async (path) => {
  open(path, { ...admin, role: 'user' })
  expect(await screen.findByText('Public projects')).toBeVisible()

  open(path, null)
  expect(await screen.findByText('Login page')).toBeVisible()
})

it('lists drafts and published projects separately, with edit links', async () => {
  const requested: (string | null)[] = []
  server.use(
    http.get('*/api/projects', ({ request }) => {
      requested.push(new URL(request.url).searchParams.get('IsActive'))
      return HttpResponse.json({ items: [project], totalCount: 1, page: 1, pageSize: 12 })
    }),
  )
  open('/admin/projects')

  expect(await screen.findByRole('link', { name: 'Edit Garden planner' })).toHaveAttribute(
    'href',
    '/admin/projects/p1/edit',
  )

  await userEvent.click(screen.getByRole('link', { name: 'Published' }))
  expect(await screen.findByRole('heading', { name: 'Published projects' })).toBeVisible()
  await waitFor(() => expect(requested).toEqual(['false', 'true']))
})

it('creates a draft and continues on its edit page', async () => {
  let body: unknown
  server.use(
    http.post('*/api/projects', async ({ request }) => {
      body = await request.json()
      return HttpResponse.json(project, { status: 201 })
    }),
  )
  const router = open('/admin/projects/new')

  await retype('Name', '  Garden planner ')
  await retype('Short description', 'Coordinate volunteer shifts.')
  await retype('Text', 'Help **wanted**')
  await retype('Tags', 'React, C#,, ')
  await userEvent.click(await screen.findByLabelText('Web'))
  await click('Create draft')

  await waitFor(() => expect(router.state.location.pathname).toBe('/admin/projects/p1/edit'))
  expect(body).toEqual({
    name: 'Garden planner',
    shortDescription: 'Coordinate volunteer shifts.',
    fullDescription: [{ type: 'Text', text: 'Help **wanted**', language: '' }],
    tags: ['React', 'C#'],
    workFieldIds: ['web'],
  })
})

it('explains invalid fields without sending them', async () => {
  const create = vi.fn(() => HttpResponse.json(project, { status: 201 }))
  server.use(http.post('*/api/projects', create))
  open('/admin/projects/new')

  await retype('Name', 'ab')
  await retype('Tags', 'React, react')
  await click('Create draft')

  expect(await screen.findByText('Use at least 3 characters.')).toBeVisible()
  expect(screen.getByText('Each tag can be used only once.')).toBeVisible()
  expect(screen.getByText('Choose at least one work field.')).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('ab')
  expect(create).not.toHaveBeenCalled()
})

it('builds the description out of blocks', async () => {
  let blocks: unknown
  server.use(
    http.put('*/api/projects/p1', async ({ request }) => {
      const body = (await request.json()) as Project
      blocks = body.fullDescription
      return HttpResponse.json({ ...project, ...body, workFields: project.workFields })
    }),
  )
  open('/admin/projects/p1/edit')
  const block = async (name: string) => within(await screen.findByRole('group', { name }))
  expect((await block('Header block 1')).getByLabelText('Header')).toHaveValue('Help wanted')

  await click('Add text')
  await userEvent.type((await block('Text block 3')).getByLabelText('Text'), 'Bring gloves.')
  await click('Add code')
  await userEvent.type((await block('Code block 4')).getByLabelText('Code'), '  npm start')
  await userEvent.type((await block('Code block 4')).getByLabelText('Language'), 'bash')
  await click('Move Code block 4 up')
  await click('Remove Header block 1')
  await click('Save')

  await waitFor(() =>
    expect(blocks).toEqual([
      { type: 'Text', text: 'Choose a garden.', language: '' },
      { type: 'Code', text: '  npm start', language: 'bash' },
      { type: 'Text', text: 'Bring gloves.', language: '' },
    ]),
  )
  await waitFor(() => expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument())
  expect((await block('Text block 3')).getByLabelText('Text')).toHaveValue('Bring gloves.')
})

it('points at the block that has to be fixed, even from the preview', async () => {
  open('/admin/projects/p1/edit')
  await click('Add header')
  await click('Preview')
  await click('Save')

  const added = await screen.findByRole('group', { name: 'Header block 3' })
  expect(await within(added).findByText('Fill in or remove this block.')).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Description preview' })).not.toBeInTheDocument()

  for (const name of ['Header block 3', 'Text block 2', 'Header block 1']) {
    await click('Remove ' + name)
  }
  await click('Save')
  expect(await screen.findByText('Add at least one block.')).toBeVisible()
})

it('previews blocks without raw HTML and keeps the text', async () => {
  open('/admin/projects/p1/edit')
  await retype('Text', 'Join **us** <b>now</b>')

  await click('Preview')
  const preview = screen.getByRole('region', { name: 'Description preview' })
  expect(within(preview).getByRole('heading', { name: 'Help wanted' })).toBeVisible()
  expect(within(preview).getByText('us').tagName).toBe('STRONG')
  expect(preview.querySelector('b')).toBeNull()

  await click('Write')
  expect(screen.getByLabelText('Text')).toHaveValue('Join **us** <b>now</b>')
})

it('saves with the version returned by the previous write', async () => {
  const versions: unknown[] = []
  server.use(
    http.put('*/api/projects/p1', async ({ request }) => {
      const { rowVersion, name } = (await request.json()) as Project
      versions.push(rowVersion)
      project = { ...project, name, rowVersion: Number(rowVersion) + 1 }
      return HttpResponse.json(project)
    }),
  )
  open('/admin/projects/p1/edit')
  expect(await screen.findByRole('button', { name: 'Save' })).toBeDisabled()

  await retype('Name', 'First name')
  await click('Save')
  await waitFor(() => expect(screen.queryByText('Unsaved changes')).not.toBeInTheDocument())

  await retype('Name', 'Second name')
  await click('Save')
  await waitFor(() => expect(versions).toEqual([10, 11]))
})

it('shows server validation and duplicate names next to the field', async () => {
  server.use(
    http.put(
      '*/api/projects/p1',
      () =>
        HttpResponse.json({ errors: { 'Tags[0]': ['This tag is not allowed.'] } }, { status: 400 }),
      { once: true },
    ),
    http.put('*/api/projects/p1', () => conflict(duplicate)),
  )
  open('/admin/projects/p1/edit')
  await retype('Name', 'Taken name')

  await click('Save')
  expect(await screen.findByText('This tag is not allowed.')).toBeVisible()
  expect(screen.getByLabelText('Tags')).toBeInvalid()

  await click('Save')
  expect(await screen.findByText('Another project already has this name.')).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('Taken name')
})

it('keeps typed text after a stale save and lets it replace the newer version', async () => {
  let saved: unknown
  server.use(
    http.put('*/api/projects/p1', async ({ request }) => {
      const body = (await request.json()) as Project
      if (body.rowVersion !== project.rowVersion) return conflict(stale)

      saved = body
      return HttpResponse.json({ ...project, name: body.name, rowVersion: 21 })
    }),
  )
  open('/admin/projects/p1/edit')
  await retype('Name', 'My name')

  project = { ...draft, name: 'Their name', rowVersion: 20 }
  await click('Save')
  expect(await screen.findByText(/was changed elsewhere/)).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('My name')
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()

  await click('Keep my text')
  await waitFor(() => expect(screen.queryByText(/was changed elsewhere/)).not.toBeInTheDocument())
  expect(screen.getByLabelText('Name')).toHaveValue('My name')

  await click('Save')
  await waitFor(() => expect(saved).toMatchObject({ name: 'My name', rowVersion: 20 }))
})

it('can drop the typed text for the latest version', async () => {
  server.use(http.put('*/api/projects/p1', () => conflict(stale)))
  open('/admin/projects/p1/edit')
  await retype('Name', 'My name')

  project = { ...draft, name: 'Their name', rowVersion: 20 }
  await click('Save')
  await click('Load latest version')

  await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue('Their name'))
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
})

it('drops a work field that was deleted while it was chosen', async () => {
  server.use(
    http.put('*/api/projects/p1', () =>
      HttpResponse.json({ errors: { WorkFieldIds: ['Unknown work field.'] } }, { status: 400 }),
    ),
  )
  open('/admin/projects/p1/edit')
  await retype('Name', 'My name')
  await userEvent.click(screen.getByLabelText('Data'))

  workFields = [web]
  await click('Save')

  expect(await screen.findByText(/A chosen work field no longer exists/)).toBeVisible()
  expect(screen.queryByLabelText('Data')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Web')).toBeChecked()
  expect(screen.getByLabelText('Name')).toHaveValue('My name')
})

it('publishes and unpublishes after confirmation', async () => {
  const calls: string[] = []
  server.use(
    http.patch('*/api/projects/:action/p1', ({ params, request }) => {
      calls.push(params.action + new URL(request.url).search)
      project = {
        ...project,
        deactivatedAt: params.action === 'activate' ? null : '2026-01-02T00:00:00Z',
        rowVersion: Number(project.rowVersion) + 1,
      }
      return HttpResponse.json(project)
    }),
  )
  open('/admin/projects/p1/edit')

  await click('Publish')
  await confirm('Cancel')
  expect(calls).toEqual([])

  await click('Publish')
  await confirm('Publish')
  expect(await screen.findByRole('heading', { name: 'Published' })).toBeVisible()

  // Unpublishing keeps unsaved text, unlike publishing, which has to wait for a save.
  await retype('Name', 'Unsaved name')
  await click('Unpublish')
  await confirm('Unpublish')
  expect(await screen.findByRole('heading', { name: 'Draft' })).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('Unsaved name')
  expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled()
  expect(calls).toEqual(['activate?rowVersion=10', 'deactivate?rowVersion=11'])
})

it('asks to reload before publishing an outdated project', async () => {
  server.use(http.patch('*/api/projects/activate/p1', () => conflict(stale)))
  open('/admin/projects/p1/edit')

  await click('Publish')
  await confirm('Publish')

  expect(await screen.findByText(/was changed elsewhere/)).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Keep my text' })).not.toBeInTheDocument()
})

it('deletes a project after confirmation and reports a failure', async () => {
  server.use(
    http.delete('*/api/projects/p1', () => new HttpResponse(null, { status: 500 }), { once: true }),
    http.delete('*/api/projects/p1', () => new HttpResponse(null, { status: 204 })),
  )
  const router = open('/admin/projects/p1/edit')

  await click('Delete')
  await confirm('Delete')
  expect(await screen.findByText('Could not delete this project. Please try again.')).toBeVisible()

  await confirm('Delete')
  await waitFor(() => expect(router.state.location.pathname).toBe('/admin/projects'))
})

it('creates a work field and keeps the text when the name is taken', async () => {
  server.use(
    http.post('*/api/work-fields', () => conflict(duplicate), { once: true }),
    http.post('*/api/work-fields', async ({ request }) => {
      const created = { ...web, ...((await request.json()) as object), id: 'new-id' }
      workFields = [...workFields, created]
      return HttpResponse.json(created, { status: 201 })
    }),
  )
  open('/admin/work-fields')
  await screen.findByRole('heading', { name: 'Web' })
  await click('New work field')

  await retype('Name', 'W')
  await click('Create')
  expect(await screen.findByText('Use at least 2 characters.')).toBeVisible()

  await retype('Name', 'Mobile')
  await click('Create')
  expect(await screen.findByText('Another work field already has this name.')).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveValue('Mobile')

  await click('Create')
  expect(await screen.findByRole('heading', { name: 'Mobile' })).toBeVisible()
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
})

it('edits a work field and recovers from a stale version', async () => {
  server.use(
    http.put('*/api/work-fields/web', async ({ request }) => {
      const body = (await request.json()) as WorkField
      const current = workFields.find((field) => field.id === 'web')!
      if (body.rowVersion !== current.rowVersion) return conflict(stale)

      const updated = { ...current, name: body.name, rowVersion: 6 }
      workFields = [data, updated]
      return HttpResponse.json(updated)
    }),
  )
  open('/admin/work-fields')
  await click('Edit Web')
  await retype('Name', 'Web apps')

  workFields = [data, { ...web, name: 'Websites', rowVersion: 5 }]
  await click('Save')
  await click('Keep my text')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled())
  await click('Save')

  expect(await screen.findByRole('heading', { name: 'Web apps' })).toBeVisible()
})

it('deletes a work field unless a project uses it', async () => {
  server.use(
    http.delete('*/api/work-fields/web', () => conflict(assigned)),
    http.delete('*/api/work-fields/data', () => {
      workFields = [web]
      return new HttpResponse(null, { status: 204 })
    }),
  )
  open('/admin/work-fields')

  await click('Delete Web')
  await confirm('Delete')
  expect(await screen.findByText(/At least one project uses this work field/)).toBeVisible()
  await confirm('Cancel')

  await click('Delete Data')
  await confirm('Delete')
  await waitFor(() => expect(screen.queryByText('Data')).not.toBeInTheDocument())
  expect(screen.getByRole('heading', { name: 'Web' })).toBeVisible()
})
