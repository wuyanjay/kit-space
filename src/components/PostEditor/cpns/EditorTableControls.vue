<script setup lang="ts">
import { findParentNodeClosestToPos } from '@tiptap/core'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { CSSProperties } from 'vue'
import type { EditorTableControlsProps } from '../type'

const props = defineProps<EditorTableControlsProps>()

const visible = ref(false)
const resizing = ref(false)
const tableRect = ref<DOMRect | null>(null)

let updateFrame = 0
let resizeObserver: ResizeObserver | null = null
let observedTable: HTMLElement | null = null
let unbindEditor = (): void => {}

const toolbarStyle = computed<CSSProperties>(() => {
  const rect = tableRect.value
  if (!rect) return {}
  const maximumLeft = Math.max(8, window.innerWidth - 482)
  return {
    position: 'fixed',
    top: `${Math.max(88, rect.top - 60)}px`,
    left: `${Math.min(Math.max(8, rect.left), maximumLeft)}px`,
  }
})

const addColumnStyle = computed<CSSProperties>(() => {
  const rect = tableRect.value
  if (!rect) return {}
  return {
    position: 'fixed',
    top: `${rect.top + rect.height / 2 - 20}px`,
    left: `${Math.min(window.innerWidth - 44, rect.right + 8)}px`,
  }
})

const addRowStyle = computed<CSSProperties>(() => {
  const rect = tableRect.value
  if (!rect) return {}
  return {
    position: 'fixed',
    top: `${Math.min(window.innerHeight - 44, rect.bottom + 8)}px`,
    left: `${rect.left + rect.width / 2 - 20}px`,
  }
})

const resizeStyle = computed<CSSProperties>(() => {
  const rect = tableRect.value
  if (!rect) return {}
  return {
    position: 'fixed',
    top: `${Math.min(window.innerHeight - 44, rect.bottom + 8)}px`,
    left: `${Math.min(window.innerWidth - 44, rect.right + 8)}px`,
  }
})

function getActiveTable(): HTMLTableElement | null {
  const editor = props.editor
  if (!editor?.isActive('table')) return null

  const domAtPosition = editor.view.domAtPos(editor.state.selection.from).node
  const element =
    domAtPosition instanceof HTMLElement
      ? domAtPosition
      : domAtPosition.parentElement
  return element?.closest<HTMLTableElement>('table') ?? null
}

function observeTable(table: HTMLTableElement | null): void {
  if (observedTable === table) return
  if (observedTable) resizeObserver?.unobserve(observedTable)
  observedTable = table
  if (table) resizeObserver?.observe(table)
}

function updatePosition(): void {
  cancelAnimationFrame(updateFrame)
  updateFrame = requestAnimationFrame(() => {
    const table = getActiveTable()
    observeTable(table)
    if (!table) {
      visible.value = false
      tableRect.value = null
      return
    }

    const rect = table.getBoundingClientRect()
    visible.value = rect.bottom > 80 && rect.top < window.innerHeight
    tableRect.value = rect
  })
}

function bindEditor(): void {
  unbindEditor()
  const editor = props.editor
  if (!editor) return

  const handleChange = (): void => updatePosition()
  editor.on('selectionUpdate', handleChange)
  editor.on('transaction', handleChange)
  unbindEditor = () => {
    editor.off('selectionUpdate', handleChange)
    editor.off('transaction', handleChange)
  }
  updatePosition()
}

function handleRun(command: () => boolean | void): void {
  command()
  void nextTick(updatePosition)
}

function getCurrentColumnWidths(table: HTMLTableElement): number[] {
  const columns = Array.from(table.querySelectorAll<HTMLElement>('colgroup col'))
  const cells = Array.from(
    table.querySelectorAll<HTMLElement>('tr:first-child > th, tr:first-child > td'),
  )

  if (columns.length) {
    return columns.map((column, index) => {
      const width = Number.parseFloat(column.style.width)
      return Number.isFinite(width) && width > 0
        ? width
        : Math.max(80, Math.round(cells[index]?.getBoundingClientRect().width ?? 120))
    })
  }
  return cells.map((cell) => Math.max(80, Math.round(cell.getBoundingClientRect().width)))
}

function applyColumnWidths(widths: number[]): void {
  const editor = props.editor
  if (!editor) return
  const table = findParentNodeClosestToPos(
    editor.state.selection.$anchor,
    (node) => node.type.name === 'table',
  )
  if (!table) return

  const transaction = editor.state.tr
  table.node.forEach((rowNode, rowOffset) => {
    let columnIndex = 0
    rowNode.forEach((cellNode, cellOffset) => {
      if (
        cellNode.type.name !== 'tableCell' &&
        cellNode.type.name !== 'tableHeader'
      ) {
        return
      }
      const colspan = Number(cellNode.attrs.colspan ?? 1)
      transaction.setNodeMarkup(
        table.pos + rowOffset + cellOffset + 2,
        undefined,
        {
          ...cellNode.attrs,
          colwidth: widths.slice(columnIndex, columnIndex + colspan),
        },
      )
      columnIndex += colspan
    })
  })
  editor.view.dispatch(transaction)
}

function resizeTable(targetWidth: number): void {
  const table = getActiveTable()
  if (!table) return
  const widths = getCurrentColumnWidths(table)
  const currentWidth = widths.reduce((sum, width) => sum + width, 0)
  if (!widths.length || currentWidth <= 0) return

  const nextWidth = Math.max(widths.length * 80, Math.round(targetWidth))
  const ratio = nextWidth / currentWidth
  const nextWidths = widths.map((width) => Math.max(80, Math.round(width * ratio)))
  const difference = nextWidth - nextWidths.reduce((sum, width) => sum + width, 0)
  nextWidths[nextWidths.length - 1] = Math.max(
    80,
    (nextWidths[nextWidths.length - 1] ?? 80) + difference,
  )
  applyColumnWidths(nextWidths)
}

function handleFitWidth(): void {
  const table = getActiveTable()
  const surface = table?.closest<HTMLElement>('.editor-surface')
  if (!table || !surface) return
  resizeTable(surface.clientWidth - 2)
  props.editor?.commands.focus()
}

function handleResizeStart(event: PointerEvent): void {
  const table = getActiveTable()
  if (!table) return
  event.preventDefault()
  event.stopPropagation()

  const startX = event.clientX
  const startWidth = table.getBoundingClientRect().width
  const columnCount = Math.max(1, getCurrentColumnWidths(table).length)
  resizing.value = true

  const handleMove = (moveEvent: PointerEvent): void => {
    resizeTable(
      Math.max(columnCount * 80, startWidth + moveEvent.clientX - startX),
    )
    void nextTick(updatePosition)
  }
  const handleEnd = (): void => {
    resizing.value = false
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleEnd)
    updatePosition()
  }

  window.addEventListener('pointermove', handleMove)
  window.addEventListener('pointerup', handleEnd)
}

watch(() => props.editor, bindEditor, { immediate: true })

onMounted(() => {
  resizeObserver = new ResizeObserver(updatePosition)
  window.addEventListener('resize', updatePosition)
  document.addEventListener('scroll', updatePosition, true)
  updatePosition()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(updateFrame)
  unbindEditor()
  resizeObserver?.disconnect()
  window.removeEventListener('resize', updatePosition)
  document.removeEventListener('scroll', updatePosition, true)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="table-toolbar"
      :style="toolbarStyle"
      role="toolbar"
      aria-label="当前表格操作"
    >
      <button class="table-action" type="button" title="上方加行" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().addRowBefore().run())">
        <span class="material-symbols-outlined" aria-hidden="true">vertical_align_top</span>
      </button>
      <button class="table-action" type="button" title="下方加行" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().addRowAfter().run())">
        <span class="material-symbols-outlined" aria-hidden="true">vertical_align_bottom</span>
      </button>
      <button class="table-action" type="button" title="删除行" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().deleteRow().run())">
        <span class="material-symbols-outlined" aria-hidden="true">table_rows</span>
      </button>
      <span class="table-divider" aria-hidden="true"></span>
      <button class="table-action" type="button" title="左侧加列" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().addColumnBefore().run())">
        <span class="material-symbols-outlined" aria-hidden="true">align_horizontal_left</span>
      </button>
      <button class="table-action" type="button" title="右侧加列" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().addColumnAfter().run())">
        <span class="material-symbols-outlined" aria-hidden="true">align_horizontal_right</span>
      </button>
      <button class="table-action" type="button" title="删除列" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().deleteColumn().run())">
        <span class="material-symbols-outlined" aria-hidden="true">view_column</span>
      </button>
      <span class="table-divider" aria-hidden="true"></span>
      <button class="table-action" type="button" title="切换表头" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().toggleHeaderRow().run())">
        <span class="material-symbols-outlined" aria-hidden="true">table_view</span>
      </button>
      <button class="table-action" type="button" title="合并或拆分单元格" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().mergeOrSplit().run())">
        <span class="material-symbols-outlined" aria-hidden="true">cell_merge</span>
      </button>
      <button class="table-action" type="button" title="适应编辑区宽度" @mousedown.prevent @click="handleRun(handleFitWidth)">
        <span class="material-symbols-outlined" aria-hidden="true">fit_width</span>
      </button>
      <button class="table-action table-action--danger" type="button" title="删除表格" @mousedown.prevent @click="handleRun(() => editor?.chain().focus().deleteTable().run())">
        <span class="material-symbols-outlined" aria-hidden="true">delete</span>
      </button>
    </div>

    <button
      v-if="visible"
      class="table-attach-action"
      :style="addColumnStyle"
      type="button"
      title="在表格末尾加列"
      @mousedown.prevent
      @click="handleRun(() => editor?.chain().focus().addColumnAfter().run())"
    >
      <span class="material-symbols-outlined" aria-hidden="true">add</span>
    </button>
    <button
      v-if="visible"
      class="table-attach-action"
      :style="addRowStyle"
      type="button"
      title="在表格末尾加行"
      @mousedown.prevent
      @click="handleRun(() => editor?.chain().focus().addRowAfter().run())"
    >
      <span class="material-symbols-outlined" aria-hidden="true">add</span>
    </button>
    <button
      v-if="visible"
      class="table-attach-action table-resize"
      :class="{ 'table-attach-action--active': resizing }"
      :style="resizeStyle"
      type="button"
      title="拖动调整表格整体宽度"
      @pointerdown="handleResizeStart"
    >
      <span class="material-symbols-outlined" aria-hidden="true">south_east</span>
    </button>
  </Teleport>
</template>

<style scoped>
.table-toolbar {
  z-index: 80;
  display: flex;
  align-items: center;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
  padding: 0.25rem;
}

.table-action,
.table-attach-action {
  display: inline-flex;
  width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
}

.table-action {
  border-right: 1px solid var(--color-outline-variant);
}

.table-action:hover,
.table-action:focus-visible,
.table-attach-action:hover,
.table-attach-action:focus-visible,
.table-attach-action--active {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.table-action:focus-visible,
.table-attach-action:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 2px;
}

.table-action--danger:hover,
.table-action--danger:focus-visible {
  background: var(--color-error);
  color: var(--color-on-error);
}

.table-divider {
  width: 2px;
  height: 1.5rem;
  margin: 0 0.25rem;
  background: var(--color-primary);
}

.table-attach-action {
  z-index: 80;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
}

.table-resize {
  cursor: nwse-resize;
}

.material-symbols-outlined {
  font-size: 1.125rem;
}
</style>
