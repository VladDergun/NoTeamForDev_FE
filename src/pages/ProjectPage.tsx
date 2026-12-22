import { ArrowLeft, Users } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ProjectDescription } from '@/features/projects/ProjectDescription'
import { useProject } from '@/features/projects/queries'
import { ApiError } from '@/shared/api/client'
import { ShowMore } from '@/shared/components/ShowMore'
import { Button } from '@/shared/components/ui/button'

export function ProjectPage() {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useProject(id!)
  const notFound = error instanceof ApiError && error.status === 404

  return (
    <article className="space-y-8">
      <Link
        to={data?.deactivatedAt ? '/admin/projects' : '/projects'}
        className="inline-flex items-center gap-2 text-sm font-bold text-primary"
      >
        <ArrowLeft size={16} />
        Back to projects
      </Link>
      {isPending ? (
        <p role="status">Loading project…</p>
      ) : error ? (
        <div role="alert">
          {notFound ? (
            'Project not found.'
          ) : (
            <Button onClick={() => void refetch()}>Retry loading project</Button>
          )}
        </div>
      ) : (
        <>
          <header className="max-w-4xl space-y-4">
            {data.deactivatedAt && <p className="text-primary">Draft · Only visible to admins</p>}
            <h1 className="text-4xl font-extrabold tracking-tight wrap-anywhere lg:text-5xl">
              {data.name}
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground wrap-anywhere">
              {data.shortDescription}
            </p>
            {!data.deactivatedAt && (
              <Button asChild>
                <Link to={`/projects/${data.id}/teams`}>
                  <Users />
                  Find a team
                </Link>
              </Button>
            )}
          </header>
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,60rem)_20rem] lg:justify-between lg:gap-12">
            <aside
              aria-label="About this project"
              className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm lg:sticky lg:top-6 lg:order-last lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-8"
            >
              <TagList title="Work fields" tags={data.workFields.map((field) => field.name)} />
              <TagList title="Technologies" tags={data.tags} />
            </aside>
            <ShowMore key={data.id}>
              <ProjectDescription blocks={data.fullDescription} />
            </ShowMore>
          </div>
        </>
      )}
    </article>
  )
}

function TagList({ title, tags }: { title: string; tags: string[] }) {
  if (tags.length === 0) return null

  return (
    <section className="space-y-3">
      <h2 className="font-extrabold">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li
            key={tag}
            className="rounded-lg bg-muted px-3 py-1.5 text-sm font-semibold wrap-anywhere"
          >
            {tag}
          </li>
        ))}
      </ul>
    </section>
  )
}
