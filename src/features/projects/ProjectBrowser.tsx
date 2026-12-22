import { ArrowUpRight, FolderOpen, Pencil, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Pagination } from '@/shared/components/Pagination'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useProjects } from './queries'

const pageSize = 12

/** Searchable project cards. The search and page live in the URL; other parameters are left alone. */
export function ProjectBrowser({
  active,
  emptyMessage,
  editable = false,
}: {
  active: boolean
  emptyMessage: string
  editable?: boolean
}) {
  const [params, setParams] = useSearchParams()
  const name = params.get('name') ?? ''
  const tag = params.get('tag') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)

  const { data, isPending, error, refetch } = useProjects({
    Name: name || undefined,
    Tag: tag || undefined,
    Page: page,
    PageSize: pageSize,
    IsActive: active,
  })

  function updateSearch(nextName: string, nextTag: string, nextPage = 1) {
    const next = new URLSearchParams(params)
    for (const key of ['name', 'tag', 'page']) next.delete(key)

    if (nextName) next.set('name', nextName)
    if (nextTag) next.set('tag', nextTag)
    if (nextPage > 1) next.set('page', String(nextPage))

    setParams(next)
  }

  const hasSearchOrPage = Boolean(name || tag || page > 1)

  return (
    <>
      <form
        key={params.toString()}
        className="my-7 flex flex-wrap gap-3"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const values = new FormData(event.currentTarget)
          updateSearch(String(values.get('name')).trim(), String(values.get('tag')).trim())
        }}
      >
        <div className="relative min-w-48 flex-1">
          <Search className="absolute top-3.5 left-4 text-muted-foreground" size={19} />
          <Input
            aria-label="Project name"
            name="name"
            className="bg-card pl-12"
            placeholder="Search projects"
            defaultValue={name}
          />
        </div>
        <Input
          name="tag"
          aria-label="Technology tag"
          className="w-40 grow bg-card md:w-64 md:grow-0"
          placeholder="Technology tag"
          defaultValue={tag}
        />
        <Button className="h-12 px-8">Search</Button>
        {hasSearchOrPage && (
          <Button type="button" variant="ghost" onClick={() => updateSearch('', '')}>
            Clear
          </Button>
        )}
      </form>

      {isPending ? (
        <p role="status">Loading projects…</p>
      ) : error ? (
        <div role="alert" className="rounded-2xl border bg-card p-10 text-center">
          <h2 className="mb-4 text-lg font-bold">Projects are unavailable right now.</h2>
          <Button variant="outline" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed py-16 text-center">
          <FolderOpen className="mx-auto mb-3 text-primary" size={36} />
          <h2 className="font-bold">{hasSearchOrPage ? 'No matching projects' : emptyMessage}</h2>
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {data.items.map((project) => (
              <article
                className="relative flex flex-col gap-4 rounded-2xl border bg-card p-6 wrap-anywhere transition-colors hover:border-primary"
                key={project.id}
              >
                <p className="text-sm font-bold text-primary">
                  {project.workFields.map((field) => field.name).join(' · ')}
                </p>
                <h2 className="flex justify-between gap-4 text-xl font-extrabold">
                  {/* The link covers the whole card, so Edit has to sit above it. */}
                  <Link to={'/projects/' + project.id} className="after:absolute after:inset-0">
                    {project.name}
                  </Link>
                  <ArrowUpRight aria-hidden className="shrink-0" size={20} />
                </h2>
                <p className="mb-auto leading-relaxed text-muted-foreground">
                  {project.shortDescription}
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((projectTag) => (
                    <span
                      className="rounded-lg bg-muted px-2.5 py-1 text-sm font-semibold"
                      key={projectTag}
                    >
                      {projectTag}
                    </span>
                  ))}
                </div>
                {editable && (
                  <Button variant="outline" className="relative z-10 self-start" asChild>
                    <Link
                      to={'/admin/projects/' + project.id + '/edit'}
                      aria-label={'Edit ' + project.name}
                    >
                      <Pencil />
                      Edit
                    </Link>
                  </Button>
                )}
              </article>
            ))}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={Number(data.totalCount)}
            onChange={(next) => updateSearch(name, tag, next)}
          />
        </>
      )}
    </>
  )
}
