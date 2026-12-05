import { onBeforeUnmount, onMounted, ref } from 'vue'

import { revealHeadingInEditor } from '../extensions/HeadingFold'

import type { Editor } from '@tiptap/vue-3'
import type { Ref } from 'vue'
import type { EditorOutlineItem } from '../type'

function createHeadingId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `heading-${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`
  }
  return `heading-${Date.now().toString(36)}`
}

function createUniqueHeadingId(usedIds: Set<string>): string {
  let id = createHeadingId()
  let suffix = 1

  while (usedIds.has(id)) {
    id = `${createHeadingId()}-${suffix}`
    suffix += 1
  }

  return id
}

export function useEditorOutline(
  editor: Ref<Editor | null | undefined>,
) {
  const outlineOpen = ref(true)
  const outlineItems = ref<EditorOutlineItem[]>([])
  const activeOutlineId = ref('')
  let outlineTimer: ReturnType<typeof setTimeout> | undefined

  function refreshOutline(): void {
    const currentEditor = editor.value
    if (!currentEditor) return

    const nextItems: EditorOutlineItem[] = []
    const usedIds = new Set<string>()
    const transaction = currentEditor.state.tr
    let changed = false

    currentEditor.state.doc.descendants((node, position) => {
      if (node.type.name !== 'heading') return true

      const currentId = String(node.attrs.id || '')
      const id =
        currentId && !usedIds.has(currentId)
          ? currentId
          : createUniqueHeadingId(usedIds)
      const level = Number(node.attrs.level || 1)
      usedIds.add(id)

      if (currentId !== id) {
        transaction.setNodeMarkup(position, undefined, { ...node.attrs, id })
        changed = true
      }
      nextItems.push({
        id,
        text: node.textContent || '未命名标题',
        level,
      })
      return false
    })

    if (changed) {
      transaction.setMeta('addToHistory', false)
      currentEditor.view.dispatch(transaction)
    }

    outlineItems.value = nextItems
    if (!nextItems.some((item) => item.id === activeOutlineId.value)) {
      activeOutlineId.value = nextItems[0]?.id ?? ''
    }
  }

  function scheduleOutlineRefresh(): void {
    clearTimeout(outlineTimer)
    outlineTimer = setTimeout(refreshOutline, 300)
  }

  function updateActiveOutline(): void {
    if (!outlineItems.value.length) return
    const visibleItems = outlineItems.value
      .map((item) => ({ item, element: document.getElementById(item.id) }))
      .filter(
        (entry): entry is { item: EditorOutlineItem; element: HTMLElement } =>
          entry.element instanceof HTMLElement &&
          entry.element.getClientRects().length > 0,
      )
    const current = [...visibleItems]
      .reverse()
      .find((entry) => entry.element.getBoundingClientRect().top <= 240)

    activeOutlineId.value =
      current?.item.id ?? visibleItems[0]?.item.id ?? ''
  }

  function jumpToHeading(headingId: string): void {
    const currentEditor = editor.value
    if (currentEditor) revealHeadingInEditor(currentEditor, headingId)

    window.requestAnimationFrame(() => {
      document.getElementById(headingId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
    activeOutlineId.value = headingId
  }

  onMounted(() => {
    window.addEventListener('scroll', updateActiveOutline, { passive: true })
  })

  onBeforeUnmount(() => {
    clearTimeout(outlineTimer)
    window.removeEventListener('scroll', updateActiveOutline)
  })

  return {
    outlineOpen,
    outlineItems,
    activeOutlineId,
    refreshOutline,
    scheduleOutlineRefresh,
    updateActiveOutline,
    jumpToHeading,
  }
}
