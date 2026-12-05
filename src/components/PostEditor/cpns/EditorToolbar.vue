<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type {
  EditorToolbarEmits,
  EditorToolbarProps,
} from '../type'

type ToolbarMenu = 'highlight' | 'heading' | 'align' | 'table' | null

const highlightColors = [
  { label: '黄色高亮', color: '#fef08a' },
  { label: '绿色高亮', color: '#bbf7d0' },
  { label: '蓝色高亮', color: '#bfdbfe' },
  { label: '粉色高亮', color: '#fbcfe8' },
]

const props = defineProps<EditorToolbarProps>()
const emit = defineEmits<EditorToolbarEmits>()

const activeMenu = ref<ToolbarMenu>(null)
const revision = ref(0)
const toolbarRoot = ref<HTMLElement | null>(null)

const editorReady = computed(() => Boolean(props.editor))
const formatPainterActive = computed(() => {
  revision.value
  return Boolean(props.editor?.storage.formatPainter?.active)
})
const currentHighlightColor = computed(() => {
  revision.value
  return String(props.editor?.getAttributes('highlight').color || '')
})

let unbindEditor = (): void => {}

function bindEditor(): void {
  unbindEditor()
  if (!props.editor) return

  const handleChange = (): void => {
    revision.value += 1
  }

  props.editor.on('transaction', handleChange)
  props.editor.on('selectionUpdate', handleChange)
  unbindEditor = () => {
    props.editor?.off('transaction', handleChange)
    props.editor?.off('selectionUpdate', handleChange)
  }
}

function isActive(
  name: string | Record<string, unknown>,
  attributes?: Record<string, unknown>,
): boolean {
  revision.value
  if (!props.editor) return false
  return typeof name === 'string'
    ? props.editor.isActive(name, attributes)
    : props.editor.isActive(name)
}

function handleRun(command: () => boolean | void): void {
  command()
  activeMenu.value = null
  revision.value += 1
}

function handleToggleMenu(menu: Exclude<ToolbarMenu, null>): void {
  activeMenu.value = activeMenu.value === menu ? null : menu
}

function handleToggleFormatPainter(): void {
  const editor = props.editor
  if (!editor) return

  if (editor.storage.formatPainter?.active) {
    editor.commands.disableFormatPainter()
    return
  }

  editor.commands.enableFormatPainter()
}

function handleSetHighlight(color: string | null): void {
  if (!props.editor) return
  if (color) props.editor.chain().focus().setHighlight({ color }).run()
  else props.editor.chain().focus().unsetHighlight().run()
  activeMenu.value = null
  revision.value += 1
}

function handleToolbarMouseDown(event: MouseEvent): void {
  if (
    event.target instanceof Element &&
    event.target.closest('button:not(:disabled)')
  ) {
    event.preventDefault()
  }
}

function handleInsertTable(rows: number, columns: number): void {
  handleRun(() =>
    props.editor
      ?.chain()
      .focus()
      .insertTable({ rows, cols: columns, withHeaderRow: true })
      .run(),
  )
}

function handleDocumentPointerDown(event: PointerEvent): void {
  if (
    activeMenu.value &&
    event.target instanceof Node &&
    !toolbarRoot.value?.contains(event.target)
  ) {
    activeMenu.value = null
  }
}

function handleWindowKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    activeMenu.value = null
  }
}

watch(() => props.editor, bindEditor, { immediate: true })

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
  window.addEventListener('keydown', handleWindowKeydown)
})

onBeforeUnmount(() => {
  unbindEditor()
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
  window.removeEventListener('keydown', handleWindowKeydown)
})
</script>

<template>
  <section
    ref="toolbarRoot"
    class="editor-toolbar sticky top-20 z-30 border-b-4 border-primary bg-surface-container-lowest px-4 sm:px-8"
    aria-label="富文本工具栏"
    @mousedown="handleToolbarMouseDown"
  >
    <div class="editor-toolbar__main flex flex-nowrap items-center gap-2">
      <button
        class="tool-button"
        type="button"
        title="撤销"
        :disabled="!editorReady || !editor?.can().chain().focus().undo().run()"
        @click="handleRun(() => editor?.chain().focus().undo().run())"
      >
        <span class="material-symbols-outlined" aria-hidden="true">undo</span>
      </button>
      <button
        class="tool-button"
        type="button"
        title="重做"
        :disabled="!editorReady || !editor?.can().chain().focus().redo().run()"
        @click="handleRun(() => editor?.chain().focus().redo().run())"
      >
        <span class="material-symbols-outlined" aria-hidden="true">redo</span>
      </button>
      <button
        class="tool-button"
        :class="{ 'tool-button--active': formatPainterActive }"
        type="button"
        title="格式刷：先选择样式来源，再点击格式刷并选择目标文字"
        :disabled="!editorReady || (!formatPainterActive && editor?.state.selection.empty)"
        @click="handleToggleFormatPainter"
      >
        <span class="material-symbols-outlined" aria-hidden="true">format_paint</span>
      </button>

      <span class="tool-divider" aria-hidden="true"></span>

      <button class="tool-button" :class="{ 'tool-button--active': isActive('bold') }" type="button" title="加粗" @click="handleRun(() => editor?.chain().focus().toggleBold().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_bold</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('italic') }" type="button" title="斜体" @click="handleRun(() => editor?.chain().focus().toggleItalic().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_italic</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('underline') }" type="button" title="下划线" @click="handleRun(() => editor?.chain().focus().toggleUnderline().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_underlined</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('strike') }" type="button" title="删除线" @click="handleRun(() => editor?.chain().focus().toggleStrike().run())">
        <span class="material-symbols-outlined" aria-hidden="true">strikethrough_s</span>
      </button>
      <div class="relative">
        <button
          class="tool-button"
          :class="{ 'tool-button--active': isActive('highlight') || activeMenu === 'highlight' }"
          type="button"
          title="高亮颜色"
          aria-haspopup="menu"
          :aria-expanded="activeMenu === 'highlight'"
          @click="handleToggleMenu('highlight')"
        >
          <span class="material-symbols-outlined" aria-hidden="true">ink_highlighter</span>
        </button>
        <div v-if="activeMenu === 'highlight'" class="tool-menu" role="menu">
          <button
            v-for="option in highlightColors"
            :key="option.color"
            class="tool-menu-item tool-menu-item--color"
            :class="{ 'tool-menu-item--active': currentHighlightColor === option.color }"
            type="button"
            @click="handleSetHighlight(option.color)"
          >
            <span class="highlight-swatch" :style="{ backgroundColor: option.color }" aria-hidden="true"></span>
            {{ option.label }}
          </button>
          <button class="tool-menu-item" type="button" @click="handleSetHighlight(null)">
            取消高亮
          </button>
        </div>
      </div>

      <span class="tool-divider" aria-hidden="true"></span>

      <button class="tool-button" :class="{ 'tool-button--active': isActive('paragraph') }" type="button" title="正文" @click="handleRun(() => editor?.chain().focus().setParagraph().run())">
        <span class="material-symbols-outlined" aria-hidden="true">notes</span>
      </button>
      <div class="relative">
        <button class="tool-button tool-button--wide" type="button" aria-haspopup="menu" :aria-expanded="activeMenu === 'heading'" @click="handleToggleMenu('heading')">
          标题 <span class="material-symbols-outlined text-base" aria-hidden="true">arrow_drop_down</span>
        </button>
        <div v-if="activeMenu === 'heading'" class="tool-menu" role="menu">
          <button v-for="level in [1, 2, 3]" :key="level" class="tool-menu-item" :class="{ 'tool-menu-item--active': isActive('heading', { level }) }" type="button" @click="handleRun(() => editor?.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run())">
            H{{ level }} / {{ level === 1 ? '一级标题' : level === 2 ? '二级标题' : '三级标题' }}
          </button>
        </div>
      </div>

      <div class="relative">
        <button class="tool-button tool-button--wide" type="button" aria-haspopup="menu" :aria-expanded="activeMenu === 'align'" @click="handleToggleMenu('align')">
          对齐 <span class="material-symbols-outlined text-base" aria-hidden="true">arrow_drop_down</span>
        </button>
        <div v-if="activeMenu === 'align'" class="tool-menu" role="menu">
          <button v-for="alignment in ['left', 'center', 'right', 'justify']" :key="alignment" class="tool-menu-item" :class="{ 'tool-menu-item--active': isActive({ textAlign: alignment }) }" type="button" @click="handleRun(() => editor?.chain().focus().setTextAlign(alignment).run())">
            {{ alignment === 'left' ? '左对齐' : alignment === 'center' ? '居中对齐' : alignment === 'right' ? '右对齐' : '两端对齐' }}
          </button>
        </div>
      </div>

      <button class="tool-button" :class="{ 'tool-button--active': isActive('bulletList') }" type="button" title="无序列表" @click="handleRun(() => editor?.chain().focus().toggleBulletList().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_list_bulleted</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('orderedList') }" type="button" title="有序列表" @click="handleRun(() => editor?.chain().focus().toggleOrderedList().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_list_numbered</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('blockquote') }" type="button" title="引用" @click="handleRun(() => editor?.chain().focus().toggleBlockquote().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_quote</span>
      </button>

      <span class="tool-divider" aria-hidden="true"></span>

      <button class="tool-button" :class="{ 'tool-button--active': isActive('code') }" type="button" title="行内代码" @click="handleRun(() => editor?.chain().focus().toggleCode().run())">
        <span class="material-symbols-outlined" aria-hidden="true">code</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('codeBlock') }" type="button" title="代码块" @click="handleRun(() => editor?.chain().focus().toggleCodeBlock({ language: 'plaintext' }).run())">
        <span class="material-symbols-outlined" aria-hidden="true">code_blocks</span>
      </button>

      <span class="tool-divider" aria-hidden="true"></span>

      <button class="tool-button" type="button" title="行内公式" @click="emit('open-dialog', 'math-inline')">
        <span class="font-mono text-sm font-bold" aria-hidden="true">fx</span>
      </button>
      <button class="tool-button" type="button" title="块级公式" @click="emit('open-dialog', 'math-block')">
        <span class="font-mono text-sm font-bold" aria-hidden="true">Σ</span>
      </button>

      <span class="tool-divider" aria-hidden="true"></span>

      <div class="relative">
        <button class="tool-button tool-button--wide" type="button" aria-haspopup="menu" :aria-expanded="activeMenu === 'table'" @click="handleToggleMenu('table')">
          表格 <span class="material-symbols-outlined text-base" aria-hidden="true">arrow_drop_down</span>
        </button>
        <div v-if="activeMenu === 'table'" class="tool-menu" role="menu">
          <button class="tool-menu-item" type="button" @click="handleInsertTable(2, 2)">2 × 2 表格</button>
          <button class="tool-menu-item" type="button" @click="handleInsertTable(3, 3)">3 × 3 表格</button>
          <button class="tool-menu-item" type="button" @click="handleInsertTable(4, 4)">4 × 4 表格</button>
          <button class="tool-menu-item" type="button" @click="handleInsertTable(6, 4)">6 × 4 表格</button>
        </div>
      </div>
      <button class="tool-button" type="button" title="插入图片" @click="emit('open-dialog', 'image')">
        <span class="material-symbols-outlined" aria-hidden="true">add_photo_alternate</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': isActive('link') }" type="button" title="插入链接" @click="emit('open-dialog', 'link')">
        <span class="material-symbols-outlined" aria-hidden="true">link</span>
      </button>
      <button class="tool-button" type="button" title="分隔线" @click="handleRun(() => editor?.chain().focus().setHorizontalRule().run())">
        <span class="material-symbols-outlined" aria-hidden="true">horizontal_rule</span>
      </button>
      <button class="tool-button" type="button" title="清除格式" @click="handleRun(() => editor?.chain().focus().clearNodes().unsetAllMarks().run())">
        <span class="material-symbols-outlined" aria-hidden="true">format_clear</span>
      </button>
      <button class="tool-button" :class="{ 'tool-button--active': outlineOpen }" type="button" title="切换大纲" @click="emit('toggle-outline')">
        <span class="material-symbols-outlined" aria-hidden="true">toc</span>
      </button>
    </div>

  </section>
</template>

<style scoped>
.tool-button {
  display: inline-flex;
  min-width: 2.5rem;
  height: 2.5rem;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-outline-variant);
  background: var(--color-background);
  color: var(--color-primary);
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;
}

.editor-toolbar {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 84px;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}

.editor-toolbar__main {
  width: 100%;
}

.tool-button:hover,
.tool-button--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.tool-button:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 2px;
}

.tool-button:disabled {
  border-color: var(--color-outline-variant);
  color: var(--color-outline);
  background: var(--color-surface-container-lowest);
}

.tool-button--wide {
  gap: 0.25rem;
  padding: 0 0.75rem;
  font-family: var(--font-headline);
  font-size: 0.75rem;
  font-weight: 700;
}

.tool-divider {
  width: 2px;
  height: 2rem;
  margin: 0 0.25rem;
  background: var(--color-outline-variant);
}

.tool-menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  z-index: 50;
  width: 12rem;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
}

.tool-menu-item {
  display: block;
  width: 100%;
  border-bottom: 1px solid var(--color-outline-variant);
  padding: 0.75rem 1rem;
  color: var(--color-primary);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-align: left;
}

.tool-menu-item:last-child { border-bottom: 0; }
.tool-menu-item:hover,
.tool-menu-item:focus-visible,
.tool-menu-item--active { background: var(--color-primary); color: var(--color-on-primary); }

.tool-menu-item:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -4px;
}

.tool-menu-item--color {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.highlight-swatch {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  border: 2px solid var(--color-primary);
}

@media (max-width: 640px) {
  .tool-divider { display: none; }
}
</style>
