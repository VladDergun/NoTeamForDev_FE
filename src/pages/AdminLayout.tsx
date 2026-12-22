import { NavLink, Outlet } from 'react-router'

const sections = [
  ['/admin/projects', 'Projects'],
  ['/admin/work-fields', 'Work fields'],
]

export function AdminLayout() {
  return (
    <>
      <p className="mb-3 text-xs font-extrabold tracking-[.18em] text-primary uppercase">
        Admin workspace
      </p>
      <nav aria-label="Admin sections" className="mb-8 flex gap-6 border-b">
        {sections.map(([path, label]) => (
          <NavLink
            key={path}
            to={path}
            className="-mb-px border-b-2 border-transparent pb-3 text-sm font-bold text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
