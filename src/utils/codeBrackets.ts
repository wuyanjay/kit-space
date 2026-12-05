export interface HighlightTreeNode {
  type: string
  value?: string
  properties?: { className?: string[] }
  children?: HighlightTreeNode[]
}

export interface CodeBracketHighlight {
  start: number
  end: number
  level: number
  unmatched: boolean
}

interface TextRange {
  start: number
  end: number
}

interface OpenBracket {
  character: string
  position: number
  level: number
}

const bracketPairs: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
}

const closingBrackets = new Set(Object.values(bracketPairs))
const ignoredHighlightScopes = new Set([
  'hljs-comment',
  'hljs-meta-string',
  'hljs-quote',
  'hljs-regexp',
  'hljs-string',
])

function mergeRanges(ranges: TextRange[]): TextRange[] {
  const sortedRanges = [...ranges].sort((left, right) => left.start - right.start)
  const mergedRanges: TextRange[] = []

  sortedRanges.forEach((range) => {
    const previousRange = mergedRanges.at(-1)
    if (!previousRange || range.start > previousRange.end) {
      mergedRanges.push({ ...range })
      return
    }

    previousRange.end = Math.max(previousRange.end, range.end)
  })

  return mergedRanges
}

function getIgnoredRanges(nodes: HighlightTreeNode[]): TextRange[] {
  const ranges: TextRange[] = []
  let offset = 0

  function visit(node: HighlightTreeNode, inheritedIgnored: boolean): void {
    const classNames = node.properties?.className ?? []
    const isIgnored =
      inheritedIgnored ||
      classNames.some((className) => ignoredHighlightScopes.has(className))

    if (node.type === 'text') {
      const length = node.value?.length ?? 0
      if (isIgnored && length > 0) {
        ranges.push({ start: offset, end: offset + length })
      }
      offset += length
      return
    }

    node.children?.forEach((child) => visit(child, isIgnored))
  }

  nodes.forEach((node) => visit(node, false))
  return mergeRanges(ranges)
}

function isIgnoredPosition(position: number, ranges: TextRange[]): boolean {
  return ranges.some((range) => position >= range.start && position < range.end)
}

export function getCodeBracketHighlights(
  source: string,
  highlightedNodes: HighlightTreeNode[] = [],
): CodeBracketHighlight[] {
  const ignoredRanges = getIgnoredRanges(highlightedNodes)
  const stack: OpenBracket[] = []
  const highlights: CodeBracketHighlight[] = []

  for (let position = 0; position < source.length; position += 1) {
    if (isIgnoredPosition(position, ignoredRanges)) continue

    const character = source[position]
    if (character in bracketPairs) {
      stack.push({ character, position, level: stack.length })
      continue
    }

    if (!closingBrackets.has(character)) continue

    const opening = stack.at(-1)
    if (!opening || bracketPairs[opening.character] !== character) {
      highlights.push({
        start: position,
        end: position + 1,
        level: 0,
        unmatched: true,
      })
      continue
    }

    stack.pop()
    highlights.push(
      {
        start: opening.position,
        end: opening.position + 1,
        level: opening.level,
        unmatched: false,
      },
      {
        start: position,
        end: position + 1,
        level: opening.level,
        unmatched: false,
      },
    )
  }

  stack.forEach((opening) => {
    highlights.push({
      start: opening.position,
      end: opening.position + 1,
      level: opening.level,
      unmatched: true,
    })
  })

  return highlights.sort((left, right) => left.start - right.start)
}

export function getCodeBracketClassName(
  highlight: CodeBracketHighlight,
): string {
  if (highlight.unmatched) return 'wuyan-bracket wuyan-bracket--unmatched'
  return `wuyan-bracket wuyan-bracket--level-${highlight.level % 4}`
}
