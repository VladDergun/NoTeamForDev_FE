import { Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { ProjectBrowser } from '@/features/projects/ProjectBrowser'
import { Button } from '@/shared/components/ui/button'

export function AdminProjectsPage() {
  const [params] = useSearchParams()
  const published = params.get('status') === 'published'

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-3xl font-extrabold tracking-tight">
          {published ? 'Published projects' : 'Draft projects'}
        </h1>
        <Button asChild>
          <Link to="/admin/projects/new">
            <Plus />
            New project
          </Link>
        </Button>
      </div>
      <nav aria-label="Project status" className="mt-5 flex gap-2">
        <Button variant={published ? 'ghost' : 'outline'} asChild>
          <Link to="/admin/projects" aria-current={published ? undefined : 'page'}>
            Drafts
          </Link>
        </Button>
        <Button variant={published ? 'outline' : 'ghost'} asChild>
          <Link to="/admin/projects?status=published" aria-current={published ? 'page' : undefined}>
            Published
          </Link>
        </Button>
      </nav>

      <ProjectBrowser
        editable
        active={published}
        emptyMessage={published ? 'No projects published yet' : 'No drafts yet'}
      />
    </>
  )
}
