import type { JSONContent } from '@tiptap/core'

export interface RenderedHeading {
  id: string
  text: string
  level: number
}

export interface PostRendererProps {
  html: string
  contentJson?: JSONContent | null
}

export interface PostRendererEmits {
  'headings-change': [headings: RenderedHeading[]]
}

export interface PostRendererExposed {
  scrollToHeading: (headingId: string) => void
}
