import { Extension } from '@tiptap/core'

import type { Mark } from '@tiptap/pm/model'

interface SelectionRange {
  from: number
  to: number
}

interface FormatPainterStorage {
  active: boolean
  copiedMarks: Mark[]
  sourceSelection: SelectionRange | null
  pendingSelection: SelectionRange | null
  applying: boolean
  removeListener?: () => void
}

declare module '@tiptap/core' {
  interface Storage {
    formatPainter: FormatPainterStorage
  }

  interface Commands<ReturnType> {
    formatPainter: {
      enableFormatPainter: () => ReturnType
      disableFormatPainter: () => ReturnType
    }
  }
}

function isSameSelection(
  first: SelectionRange | null,
  second: SelectionRange | null,
): boolean {
  return Boolean(
    first &&
      second &&
      first.from === second.from &&
      first.to === second.to,
  )
}

export const FormatPainter = Extension.create<
  Record<string, never>,
  FormatPainterStorage
>({
  name: 'formatPainter',

  addStorage() {
    return {
      active: false,
      copiedMarks: [],
      sourceSelection: null,
      pendingSelection: null,
      applying: false,
    }
  },

  addCommands() {
    return {
      enableFormatPainter:
        () =>
        ({ editor, state }) => {
          const { from, to, empty } = state.selection
          if (empty) {
            return false
          }

          const copiedMarks: Mark[] = []
          state.doc.nodesBetween(from, to, (node) => {
            node.marks.forEach((mark) => {
              if (!copiedMarks.some((item) => item.type === mark.type)) {
                copiedMarks.push(mark)
              }
            })
          })

          this.storage.active = true
          this.storage.copiedMarks = copiedMarks
          this.storage.sourceSelection = { from, to }
          editor.view.dom.style.cursor = 'copy'
          return true
        },
      disableFormatPainter:
        () =>
        ({ editor }) => {
          this.storage.active = false
          this.storage.copiedMarks = []
          this.storage.sourceSelection = null
          this.storage.pendingSelection = null
          editor.view.dom.style.cursor = ''
          return true
        },
    }
  },

  onSelectionUpdate() {
    if (!this.storage.active || this.storage.applying) {
      return
    }

    const { from, to, empty } = this.editor.state.selection
    const selection = empty ? null : { from, to }
    this.storage.pendingSelection = isSameSelection(
      this.storage.sourceSelection,
      selection,
    )
      ? null
      : selection
  },

  onCreate() {
    const ownerDocument = this.editor.view.dom.ownerDocument

    const handlePointerUp = (): void => {
      const range = this.storage.pendingSelection
      if (!this.storage.active || !range || this.storage.applying) {
        return
      }

      const { from, to, empty } = this.editor.state.selection
      if (empty || !isSameSelection(range, { from, to })) {
        return
      }

      this.storage.applying = true
      let chain = this.editor.chain().focus().unsetAllMarks()
      this.storage.copiedMarks.forEach((mark) => {
        chain = chain.setMark(mark.type.name, mark.attrs)
      })
      chain.run()
      this.storage.applying = false
      this.editor.commands.disableFormatPainter()
    }

    ownerDocument.addEventListener('pointerup', handlePointerUp, true)
    this.storage.removeListener = () => {
      ownerDocument.removeEventListener('pointerup', handlePointerUp, true)
    }
  },

  onDestroy() {
    this.storage.removeListener?.()
    this.editor.view.dom.style.cursor = ''
  },
})
