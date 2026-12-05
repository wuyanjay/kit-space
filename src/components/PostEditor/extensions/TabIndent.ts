import { Extension } from '@tiptap/core'

export const TabIndent = Extension.create({
  name: 'tabIndent',

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (
          this.editor.isActive('table') ||
          this.editor.isActive('bulletList') ||
          this.editor.isActive('orderedList')
        ) {
          return false
        }

        return this.editor.commands.insertContent(
          this.editor.isActive('codeBlock') ? '  ' : '\u00a0\u00a0\u00a0\u00a0',
        )
      },
    }
  },
})
