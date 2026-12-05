import { ref } from 'vue'

import { getMarkRange } from '@tiptap/core'
import type { Editor } from '@tiptap/vue-3'
import type { Ref } from 'vue'
import type {
  DialogConfirmPayload,
  EditorDialogMode,
  MathEditRequest,
} from '../type'

type InsertLocalImage = (file: File, alt?: string, caption?: string) => Promise<void>

export function useEditorDialogs(
  editor: Ref<Editor | null | undefined>,
  insertLocalImage: InsertLocalImage,
) {
  const dialogMode = ref<EditorDialogMode | null>(null)
  const dialogInitialText = ref('')
  const dialogInitialUrl = ref('')
  const dialogInitialLatex = ref('')
  const dialogInitialOpenInNewTab = ref(true)
  const linkSelection = ref<{ from: number; to: number } | null>(null)
  const mathEditPosition = ref<number | null>(null)

  function openDialog(mode: EditorDialogMode): void {
    const currentEditor = editor.value
    dialogInitialText.value = ''
    dialogInitialUrl.value = ''
    dialogInitialLatex.value = ''
    dialogInitialOpenInNewTab.value = true
    linkSelection.value = null
    mathEditPosition.value = null

    if (currentEditor && mode === 'link') {
      const { from, to, empty, $from } = currentEditor.state.selection
      const linkRange = empty
        ? getMarkRange($from, currentEditor.schema.marks.link)
        : null
      const range = linkRange ?? { from, to }
      linkSelection.value = range
      dialogInitialText.value = range.from === range.to
        ? ''
        : currentEditor.state.doc.textBetween(range.from, range.to, ' ')
      const linkAttributes = currentEditor.getAttributes('link')
      dialogInitialUrl.value = String(linkAttributes.href || '')
      dialogInitialOpenInNewTab.value = linkAttributes.target !== '_self'
    }

    if (currentEditor && (mode === 'math-inline' || mode === 'math-block')) {
      const { from } = currentEditor.state.selection
      const selectedNode = currentEditor.state.doc.nodeAt(from)
      const expectedName = mode === 'math-inline' ? 'mathInline' : 'mathBlock'
      if (selectedNode?.type.name === expectedName) {
        dialogInitialLatex.value = String(selectedNode.attrs.latex || '')
        mathEditPosition.value = from
      }
    }

    dialogMode.value = mode
  }

  function openMathDialog(request: MathEditRequest): void {
    dialogInitialText.value = ''
    dialogInitialUrl.value = ''
    dialogInitialLatex.value = request.latex
    linkSelection.value = null
    mathEditPosition.value = request.position
    dialogMode.value = request.mode
  }

  function applyLink(payload: DialogConfirmPayload): void {
    const currentEditor = editor.value
    const range = linkSelection.value
    if (!currentEditor || !range) return

    if (payload.removeLink) {
      currentEditor
        .chain()
        .focus()
        .setTextSelection(range)
        .unsetLink()
        .run()
      return
    }

    if (!payload.url) return

    const attributes = {
      href: payload.url,
      target: payload.openInNewTab ? '_blank' : '_self',
      rel: payload.openInNewTab ? 'noopener noreferrer' : null,
    }
    const content = {
      type: 'text',
      text: payload.text || payload.url,
      marks: [{ type: 'link', attrs: attributes }],
    }

    if (range.from === range.to) {
      currentEditor.chain().focus().insertContent(content).run()
    } else {
      currentEditor.chain().focus().insertContentAt(range, content).run()
    }
  }

  function applyMath(payload: DialogConfirmPayload): void {
    const currentEditor = editor.value
    if (!currentEditor || !payload.latex) return

    if (mathEditPosition.value !== null) {
      currentEditor
        .chain()
        .focus()
        .command(({ tr }) => {
          tr.setNodeMarkup(mathEditPosition.value ?? 0, undefined, {
            latex: payload.latex,
          })
          return true
        })
        .run()
      return
    }

    if (payload.mode === 'math-inline') {
      currentEditor.chain().focus().setMathInline({ latex: payload.latex }).run()
    } else {
      currentEditor.chain().focus().setMathBlock({ latex: payload.latex }).run()
    }
  }

  function confirmDialog(payload: DialogConfirmPayload): void {
    if (payload.mode === 'link') {
      applyLink(payload)
    } else if (payload.mode === 'image') {
      if (payload.file) {
        void insertLocalImage(payload.file, payload.alt, payload.caption)
      } else if (payload.url) {
        editor.value
          ?.chain()
          .focus()
          .setImage({
            src: payload.url,
            alt: payload.alt || '',
            caption: payload.caption || '',
          } as never)
          .run()
      }
    } else {
      applyMath(payload)
    }
    dialogMode.value = null
  }

  return {
    dialogMode,
    dialogInitialText,
    dialogInitialUrl,
    dialogInitialLatex,
    dialogInitialOpenInNewTab,
    openDialog,
    openMathDialog,
    confirmDialog,
  }
}
