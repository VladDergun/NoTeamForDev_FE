import { createBrowserRouter, Link, Navigate } from 'react-router'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { Layout } from './Layout'
import { Guard, Login } from './RouteViews'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/projects" replace /> },
      { path: 'projects', element: <ProjectsPage /> },
      {
        path: 'projects/:id',
        lazy: async () => ({ Component: (await import('@/pages/ProjectPage')).ProjectPage }),
      },
      { path: 'login', element: <Login /> },
      {
        path: 'register',
        lazy: async () => ({
          Component: (await import('@/features/auth/Registration')).Registration,
        }),
      },
      {
        path: 'verify-email',
        lazy: async () => ({
          Component: (await import('@/features/auth/Verification')).Verification,
        }),
      },
      {
        element: <Guard />,
        children: [
          {
            path: 'profile',
            lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).ProfilePage }),
          },
          {
            path: 'welcome',
            lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).Welcome }),
          },
          {
            path: 'onboarding',
            lazy: async () => ({
              Component: (await import('@/pages/OnboardingPage')).OnboardingPage,
            }),
          },
        ],
      },
      {
        element: <Guard admin />,
        children: [{ path: 'admin/projects', element: <ProjectsPage drafts /> }],
      },
      { path: '*', element: <Link to="/projects">Page not found. Browse projects →</Link> },
    ],
  },
])
