import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

/** Grows with its text where the browser supports it, so long text needs no inner scrolling. */
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'field-sizing-content min-h-24 w-full rounded-xl border bg-background px-4 py-3 text-base leading-relaxed placeholder:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}
