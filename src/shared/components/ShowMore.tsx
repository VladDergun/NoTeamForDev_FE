import { useId, useLayoutEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '@/shared/lib/utils'
import { Button } from './ui/button'

// The fade below ends at this height. Content only slightly taller stays open: a button for a line or two is a nuisance.
const collapsedHeight = 640
const longHeight = 800

/** Cuts long content short and offers the rest behind a button. */
export function ShowMore({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const [isLong, setIsLong] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const isCut = isLong && !isOpen

  useLayoutEffect(() => {
    const content = contentRef.current!
    const measure = () => setIsLong(content.offsetHeight > longHeight)
    measure()

    // The height also changes with the window width and when the font arrives.
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  // Find in page and the Tab key scroll this box to hidden content. Open it and scroll the page there.
  function reveal({ currentTarget }: UIEvent) {
    const offset = currentTarget.scrollTop
    if (offset === 0) return

    flushSync(() => setIsOpen(true))
    window.scrollBy(0, offset)
  }

  return (
    <div className="space-y-4">
      <div
        id={id}
        className={cn('relative', isCut && 'overflow-hidden')}
        style={isCut ? { maxHeight: collapsedHeight } : undefined}
        onScroll={reveal}
      >
        <div ref={contentRef} className="flow-root">
          {children}
        </div>
        {isCut && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-background to-transparent"
          />
        )}
      </div>
      {isLong && (
        <Button
          variant="outline"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Show less' : 'Show more'}
        </Button>
      )}
    </div>
  )
}
