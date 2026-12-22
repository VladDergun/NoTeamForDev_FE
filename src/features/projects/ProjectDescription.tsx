import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Block } from './description'

/** A project description as visitors see it. */
export function ProjectDescription({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose max-w-none lg:prose-lg wrap-anywhere dark:prose-invert">
      {blocks.map((block, index) => (
        <DescriptionBlock key={index} {...block} />
      ))}
    </div>
  )
}

function DescriptionBlock({ type, text, language }: Block) {
  switch (type) {
    case 'Header':
      return <h2>{text}</h2>
    case 'Text':
      // Raw HTML and images are never rendered.
      return (
        <Markdown skipHtml remarkPlugins={[remarkGfm]} disallowedElements={['img']}>
          {text}
        </Markdown>
      )
    case 'Code':
      return (
        <figure className="overflow-hidden rounded-xl border">
          {language && (
            <figcaption className="mt-0 border-b bg-muted px-5 py-2.5 font-mono text-sm">
              {language}
            </figcaption>
          )}
          {/* Focusable, so a keyboard can scroll long lines. */}
          <pre tabIndex={0} className="my-0 rounded-none">
            <code>{text}</code>
          </pre>
        </figure>
      )
  }
}
