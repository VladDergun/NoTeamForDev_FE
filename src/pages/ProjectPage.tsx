import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useProject } from '@/features/projects/queries'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/components/ui/button'

export function ProjectPage() {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useProject(id!)
  const notFound = error instanceof ApiError && error.status === 404

  return (
    <article className="mx-auto max-w-3xl space-y-6">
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
          {data.deactivatedAt && <p className="text-primary">Draft · Only visible to you</p>}
          <h1 className="text-4xl font-extrabold tracking-tight wrap-anywhere">{data.name}</h1>
          <p className="text-muted-foreground">
            {data.workFields.map((field) => field.name).join(' · ')}
          </p>
          <div className="prose max-w-none wrap-anywhere dark:prose-invert">
            <Markdown skipHtml remarkPlugins={[remarkGfm]} disallowedElements={['img']}>
              {data.fullDescription}
            </Markdown>
          </div>
        </>
      )}
    </article>
  )
}
