import { Button } from './ui/button'

/** Previous and next buttons. Shows nothing when everything fits on one page. */
export function Pagination({
  page,
  pageSize,
  totalCount,
  onChange,
}: {
  page: number
  pageSize: number
  totalCount: number
  onChange: (page: number) => void
}) {
  if (totalCount <= pageSize) return null

  return (
    <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4">
      <Button variant="outline" disabled={page === 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      Page {page}
      <Button
        variant="outline"
        disabled={page * pageSize >= totalCount}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  )
}
