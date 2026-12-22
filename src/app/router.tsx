import { createBrowserRouter, Link, Navigate } from 'react-router'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { Layout } from './Layout'
import { Guard, Login, OnboardedOnly } from './RouteViews'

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
      {
        path: 'users/:username',
        lazy: async () => ({ Component: (await import('@/pages/UserPage')).UserPage }),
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
        path: 'forgot-password',
        lazy: async () => ({
          Component: (await import('@/features/auth/ForgotPassword')).ForgotPassword,
        }),
      },
      {
        path: 'reset-password',
        lazy: async () => ({
          Component: (await import('@/features/auth/ResetPassword')).ResetPassword,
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
            path: 'profile/edit',
            lazy: async () => ({
              Component: (await import('@/pages/EditProfilePage')).EditProfilePage,
            }),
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
        element: <Guard />,
        children: [
          {
            element: <OnboardedOnly />,
            children: [
              {
                path: 'projects/:id/teams',
                lazy: async () => ({ Component: (await import('@/pages/LobbyPage')).LobbyPage }),
              },
              {
                path: 'teams/:id',
                lazy: async () => ({ Component: (await import('@/pages/TeamPage')).TeamPage }),
              },
            ],
          },
        ],
      },
      {
        element: <Guard admin />,
        children: [
          {
            path: 'admin',
            lazy: async () => ({ Component: (await import('@/pages/AdminLayout')).AdminLayout }),
            children: [
              { index: true, element: <Navigate to="/admin/projects" replace /> },
              {
                path: 'projects',
                lazy: async () => ({
                  Component: (await import('@/pages/AdminProjectsPage')).AdminProjectsPage,
                }),
              },
              {
                path: 'projects/new',
                lazy: async () => ({
                  Component: (await import('@/pages/ProjectFormPages')).NewProjectPage,
                }),
              },
              {
                path: 'projects/:id/edit',
                lazy: async () => ({
                  Component: (await import('@/pages/ProjectFormPages')).EditProjectPage,
                }),
              },
              {
                path: 'work-fields',
                lazy: async () => ({
                  Component: (await import('@/pages/WorkFieldsPage')).WorkFieldsPage,
                }),
              },
            ],
          },
        ],
      },
      { path: '*', element: <Link to="/projects">Page not found. Browse projects →</Link> },
    ],
  },
])
