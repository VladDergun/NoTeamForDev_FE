import { test, expect } from '@playwright/test'

const project = {
  id: '123',
  name: 'Garden planner',
  shortDescription: 'Coordinate shifts',
  tags: ['React'],
  workFields: [{ id: '4', name: 'Web' }],
  deactivatedAt: null,
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/refresh', (route) => route.fulfill({ status: 401 }))
  await page.route('**/api/projects?*', (route) =>
    route.fulfill({ json: { page: 1, pageSize: 12, totalCount: 1, items: [project] } }),
  )
})

test('keeps filters in the URL and renders project Markdown without raw HTML', async ({ page }) => {
  await page.route('**/api/projects/123', (route) =>
    route.fulfill({
      json: { ...project, fullDescription: '## Help wanted\n\n<script>alert(1)</script>' },
    }),
  )

  await page.goto('/')
  await page.getByLabel('Technology tag').fill('React')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/tag=React/)

  await page.getByText('Garden planner').click()
  await expect(page.getByRole('heading', { name: 'Help wanted' })).toBeVisible()
  await expect(page.locator('article script')).toHaveCount(0)
})

test('requires authentication before showing drafts and clears access on logout', async ({
  page,
}) => {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ json: { accessToken: 'example' } }),
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: {
        id: '1',
        username: 'dev',
        email: 'dev@example.test',
        role: 'admin',
        onboardingStep: 'Completed',
      },
    }),
  )
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 204 }))

  await page.goto('/admin/projects')
  await expect(page).toHaveURL(/login/)

  await page.getByLabel('Email').fill('dev@example.test')
  await page.getByLabel('Password').fill('example')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Draft projects' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/login/)
  await expect(page.getByText('Draft projects')).toHaveCount(0)
})
