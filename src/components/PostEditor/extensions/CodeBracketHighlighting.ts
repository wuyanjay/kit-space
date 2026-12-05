import { Extension } from '@tiptap/core'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { Plugin, PluginKey } from '@tiptap/pm/state'

import {
  getCodeBracketClassName,
  getCodeBracketHighlights,
} from '@/utils/codeBrackets'
import {
  codeLowlight,
  normalizeCodeLanguage,
} from '@/utils/codeHighlighting'

import type { HighlightTreeNode } from '@/utils/codeBrackets'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'

const codeHighlightingPluginKey = new PluginKey<DecorationSet>(
  'wuyanCodeHighlighting',
)

function appendSyntaxDecorations(
  nodes: HighlightTreeNode[],
  blockStart: number,
  decorations: Decoration[],
  inheritedClasses: string[] = [],
  startOffset = 0,
): number {
  let offset = startOffset

  nodes.forEach((node) => {
    const classNames = [
      ...inheritedClasses,
      ...(node.properties?.className ?? []),
    ]

    if (node.type === 'text') {
      const length = node.value?.length ?? 0
      if (length > 0 && classNames.length > 0) {
        decorations.push(
          Decoration.inline(
            blockStart + offset,
            blockStart + offset + length,
            { class: classNames.join(' ') },
          ),
        )
      }
      offset += length
      return
    }

    offset = appendSyntaxDecorations(
      node.children ?? [],
      blockStart,
      decorations,
      classNames,
      offset,
    )
  })

  return offset
}

function createCodeDecorations(doc: ProseMirrorNode): DecorationSet {
  const decorations: Decoration[] = []

  doc.descendants((node, position) => {
    if (node.type.name !== 'codeBlock') return true

    const source = node.textContent
    const language = normalizeCodeLanguage(
      String(node.attrs.language || 'plaintext'),
    )
    let highlightedNodes: HighlightTreeNode[] = []

    if (codeLowlight.registered(language)) {
      try {
        highlightedNodes = codeLowlight.highlight(language, source)
          .children as HighlightTreeNode[]
      } catch {
        highlightedNodes = []
      }
    }

    appendSyntaxDecorations(highlightedNodes, position + 1, decorations)
    getCodeBracketHighlights(source, highlightedNodes).forEach((highlight) => {
      decorations.push(
        Decoration.inline(
          position + 1 + highlight.start,
          position + 1 + highlight.end,
          { class: getCodeBracketClassName(highlight) },
        ),
      )
    })

    return false
  })

  return DecorationSet.create(doc, decorations)
}

export const CodeBracketHighlighting = Extension.create({
  name: 'codeBracketHighlighting',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: codeHighlightingPluginKey,
        state: {
          init: (_config, state) => createCodeDecorations(state.doc),
          apply: (transaction, decorationSet, oldState, newState) => {
            if (!transaction.docChanged) {
              return decorationSet.map(transaction.mapping, newState.doc)
            }

            const oldNodeName = oldState.selection.$head.parent.type.name
            const newNodeName = newState.selection.$head.parent.type.name
            const shouldRefresh =
              oldNodeName === 'codeBlock' ||
              newNodeName === 'codeBlock'

            return shouldRefresh
              ? createCodeDecorations(newState.doc)
              : decorationSet.map(transaction.mapping, newState.doc)
          },
        },
        props: {
          decorations(state) {
            return codeHighlightingPluginKey.getState(state)
          },
        },
      }),
    ]
  },
})
