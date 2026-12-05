import { mergeAttributes, Node } from '@tiptap/core'
import katex from 'katex'

import type { NodeViewRendererProps } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { MathEditRequest } from '../type'

interface MathNodeOptions {
  onEdit: ((request: MathEditRequest) => void) | null
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mathInline: {
      setMathInline: (attributes: { latex: string }) => ReturnType
    }
    mathBlock: {
      setMathBlock: (attributes: { latex: string }) => ReturnType
    }
  }
}

function createMathNodeView(
  tagName: 'span' | 'div',
  onEdit: MathNodeOptions['onEdit'],
) {
  return ({ node, getPos, editor }: NodeViewRendererProps) => {
    const dom = document.createElement(tagName)
    dom.dataset.type = node.type.name === 'mathInline' ? 'math-inline' : 'math-block'
    dom.className = node.type.name === 'mathInline' ? 'math-inline-node' : 'math-block-node'
    let currentLatex = String(node.attrs.latex || '')

    const render = (latex: string): void => {
      currentLatex = latex
      dom.dataset.latex = latex
      try {
        katex.render(latex, dom, {
          displayMode: tagName === 'div',
          throwOnError: false,
        })
      } catch {
        dom.textContent = latex
      }
    }

    const handleDoubleClick = (event: Event): void => {
      if (!editor.isEditable || !onEdit) return
      const position = getPos()
      if (typeof position !== 'number') return

      event.preventDefault()
      event.stopPropagation()
      onEdit({
        mode: tagName === 'span' ? 'math-inline' : 'math-block',
        latex: currentLatex,
        position,
      })
    }

    render(currentLatex)
    dom.addEventListener('dblclick', handleDoubleClick)

    return {
      dom,
      update: (nextNode: ProseMirrorNode) => {
        if (nextNode.type.name !== node.type.name) {
          return false
        }
        render(String(nextNode.attrs.latex || ''))
        return true
      },
      destroy: () => dom.removeEventListener('dblclick', handleDoubleClick),
    }
  }
}

export const MathInline = Node.create<MathNodeOptions>({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,

  addOptions() {
    return { onEdit: null }
  },

  addAttributes() {
    return { latex: { default: '' } }
  },

  parseHTML() {
    return [{ tag: 'span[data-type="math-inline"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(
        { 'data-type': 'math-inline', 'data-latex': HTMLAttributes.latex },
        HTMLAttributes,
      ),
    ]
  },

  addNodeView() {
    return createMathNodeView('span', this.options.onEdit)
  },

  addCommands() {
    return {
      setMathInline:
        (attributes) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: attributes }),
    }
  },
})

export const MathBlock = Node.create<MathNodeOptions>({
  name: 'mathBlock',
  group: 'block',
  atom: true,

  addOptions() {
    return { onEdit: null }
  },

  addAttributes() {
    return { latex: { default: '' } }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="math-block"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(
        { 'data-type': 'math-block', 'data-latex': HTMLAttributes.latex },
        HTMLAttributes,
      ),
    ]
  },

  addNodeView() {
    return createMathNodeView('div', this.options.onEdit)
  },

  addCommands() {
    return {
      setMathBlock:
        (attributes) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: attributes }),
    }
  },
})
