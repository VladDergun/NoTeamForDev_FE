import { ArrowUpRight, FolderOpen, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { useProjects } from '@/features/projects/queries'
import { StackArt } from '@/features/projects/StackArt'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

const pageSize = 12

export function ProjectsPage({ drafts = false }: { drafts?: boolean }) {
  const [params, setParams] = useSearchParams()
  const name = params.get('name') ?? ''
  const tag = params.get('tag') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)

  const { data, isPending, error, refetch } = useProjects({
    Name: name || undefined,
    Tag: tag || undefined,
    Page: page,
    PageSize: pageSize,
    IsActive: !drafts,
  })

  function updateSearch(nextName: string, nextTag: string, nextPage = 1) {
    const next = new URLSearchParams()
    if (nextName) next.set('name', nextName)
    if (nextTag) next.set('tag', nextTag)
    if (nextPage > 1) next.set('page', String(nextPage))

    setParams(next)
  }

  const hasSearchOrPage = Boolean(name || tag || page > 1)
  const emptyMessage = drafts ? 'No drafts yet' : 'No projects published yet'

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-[#eeeaff] px-7 py-11 md:px-12 md:py-14 dark:bg-[#2b244a]">
        <StackArt />
        <div className="relative max-w-md md:w-1/2">
          <p className="mb-3 text-xs font-extrabold tracking-[.18em] text-primary uppercase">
            {drafts ? 'Admin workspace' : 'Project directory'}
          </p>
          <h1 className="text-4xl font-extrabold tracking-[-.05em] lg:text-5xl">
            {drafts ? 'Draft projects' : 'Find your next project'}
          </h1>
          <p className="mt-4 text-muted-foreground">
            {drafts
              ? 'Only you can see these unpublished projects.'
              : 'Explore projects by name or technology.'}
          </p>
        </div>
      </section>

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
          <Search className="absolute top-3 left-4 text-muted-foreground" size={19} />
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
          className="w-40 grow bg-card md:grow-0"
          placeholder="Technology tag"
          defaultValue={tag}
        />
        <Button className="h-11 px-6">Search</Button>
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
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((project) => (
              <Link
                className="flex flex-col gap-4 rounded-2xl border bg-card p-6 wrap-anywhere transition-colors hover:border-primary"
                key={project.id}
                to={'/projects/' + project.id}
              >
                <p className="text-xs font-bold text-primary">
                  {project.workFields.map((field) => field.name).join(' · ')}
                </p>
                <h2 className="flex justify-between gap-4 text-xl font-extrabold">
                  {project.name}
                  <ArrowUpRight className="shrink-0" size={20} />
                </h2>
                <p className="mb-auto text-sm leading-6 text-muted-foreground">
                  {project.shortDescription}
                </p>
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((projectTag) => (
                    <span
                      className="rounded-lg bg-muted px-2 py-1 text-xs font-semibold"
                      key={projectTag}
                    >
                      {projectTag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
          {Number(data.totalCount) > pageSize && (
            <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => updateSearch(name, tag, page - 1)}
              >
                Previous
              </Button>
              Page {page}
              <Button
                variant="outline"
                disabled={page * pageSize >= Number(data.totalCount)}
                onClick={() => updateSearch(name, tag, page + 1)}
              >
                Next
              </Button>
            </nav>
          )}
        </>
      )}
    </>
  )
}
