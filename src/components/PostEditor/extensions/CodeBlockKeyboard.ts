import { Extension } from '@tiptap/core'

export const CodeBlockKeyboard = Extension.create({
  name: 'codeBlockKeyboard',
  priority: 1100,

  addKeyboardShortcuts() {
    return {
      Enter: () => {
        if (!this.editor.isActive('codeBlock')) return false

        const insertedNewline = this.editor.commands.newlineInCode()
        if (insertedNewline) return true

        const { selection, tr } = this.editor.state
        if (selection.$from.parent.type.name !== 'codeBlock') return false

        this.editor.view.dispatch(
          tr
            .insertText('\n', selection.from, selection.to)
            .scrollIntoView(),
        )
        return true
      },
    }
  },
})
