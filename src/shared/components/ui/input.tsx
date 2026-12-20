import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-11 w-full rounded-xl border bg-background px-3 text-sm placeholder:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}
