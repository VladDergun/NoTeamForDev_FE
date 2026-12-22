import { ProjectBrowser } from '@/features/projects/ProjectBrowser'
import { StackArt } from '@/features/projects/StackArt'

export function ProjectsPage() {
  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-[#eeeaff] px-7 py-11 md:px-12 md:py-14 dark:bg-[#2b244a]">
        <StackArt />
        <div className="relative max-w-xl md:w-1/2">
          <p className="mb-3 text-xs font-extrabold tracking-[.18em] text-primary uppercase">
            Project directory
          </p>
          <h1 className="text-4xl font-extrabold tracking-[-.05em] lg:text-5xl">
            Find your next project
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Explore projects by name or technology.
          </p>
        </div>
      </section>

      <ProjectBrowser active emptyMessage="No projects published yet" />
    </>
  )
}
