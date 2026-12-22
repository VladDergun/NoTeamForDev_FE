import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ProjectForm } from '@/features/projects/ProjectForm'
import { useProject } from '@/features/projects/queries'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'

export function NewProjectPage() {
  return (
    <FormPage title="New project" hint="It starts as a draft. You can publish it after saving.">
      <ProjectForm />
    </FormPage>
  )
}

export function EditProjectPage() {
  const { id } = useParams()
  const { data, error, isFetchedAfterMount, refetch } = useProject(id!, { once: true })
  const notFound = error instanceof ApiError && error.status === 404

  return (
    <FormPage title="Edit project" hint="Saving a published project updates it for everyone.">
      {notFound ? (
        <p role="alert">Project not found.</p>
      ) : error ? (
        <div role="alert" className="space-y-4">
          <p>Could not load this project.</p>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      ) : !data || !isFetchedAfterMount ? (
        // Saving replaces the whole project, so never start the form from an older cached copy.
        <p role="status">Loading project…</p>
      ) : (
        <ProjectForm key={data.id} saved={data} />
      )}
    </FormPage>
  )
}

function FormPage({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="space-y-6">
      <Link
        to="/admin/projects"
        className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft size={16} />
        Back to projects
      </Link>
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-muted-foreground">{hint}</p>
      </div>
      {children}
    </div>
  )
}
