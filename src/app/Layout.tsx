import { useEffect, useState } from 'react'
import { CodeXml, LogOut, Moon, Sun } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { toast, Toaster } from 'sonner'
import { Button } from '@/shared/components/ui/button'
import { useSession } from './session'

export function Layout() {
  const { user, logout } = useSession()
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <>
      <header className="border-b bg-card">
        <div className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:gap-3 sm:px-5">
          <Link
            to="/"
            className="mr-auto flex items-center gap-2 text-lg font-extrabold tracking-tight"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <CodeXml strokeWidth={2.6} />
            </span>
            <span className="max-sm:sr-only">NoTeamForDev</span>
          </Link>
          {user?.role === 'admin' && (
            <NavLink
              to="/admin/projects"
              className="text-sm font-bold aria-[current=page]:text-primary"
            >
              Drafts
            </NavLink>
          )}
          <Button
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            className="size-9 p-0"
            variant="ghost"
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
          {user ? (
            <>
              <Link
                className="max-w-24 truncate text-sm font-bold sm:max-w-32"
                title="Your profile"
                to="/profile"
              >
                <span className="sm:hidden">Profile</span>
                <span className="hidden sm:inline">{user.username ?? 'Profile'}</span>
              </Link>
              <Button
                variant="outline"
                aria-label="Sign out"
                onClick={() =>
                  void logout().catch(() =>
                    toast.error('Sign-out could not be confirmed. Try again when online.'),
                  )
                }
              >
                <LogOut />
              </Button>
            </>
          ) : (
            <div className="flex items-center gap-1">
              <Button variant="ghost" className="px-2" asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Register</Link>
              </Button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8">
        <Outlet />
      </main>
      <Toaster theme={dark ? 'dark' : 'light'} />
    </>
  )
}
