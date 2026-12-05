<script setup lang="ts">
import { NodeViewWrapper } from '@tiptap/vue-3'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import type { NodeViewProps } from '@tiptap/core'
import type { ImageAlignment } from '../extensions/RichImage'

const props = defineProps<NodeViewProps>()

const imageElement = ref<HTMLImageElement | null>(null)
const hovering = ref(false)
const resizing = ref(false)
const editingCaption = ref(false)
const previewOpen = ref(false)
const captionDraft = ref('')

let resizeStartX = 0
let resizeStartWidth = 0

const alignment = computed<ImageAlignment>(
  () => (props.node.attrs.alignment as ImageAlignment | undefined) ?? 'center',
)
const imageWidth = computed<number | null>(() => {
  const value = Number(props.node.attrs.width)
  return Number.isFinite(value) && value > 0 ? value : null
})
const controlsVisible = computed(
  () =>
    props.editor.isEditable &&
    (props.selected || hovering.value || resizing.value || editingCaption.value),
)
const foldedByHeading = computed(() =>
  props.decorations.some(
    (decoration) => decoration.type.attrs['data-heading-folded'] === 'true',
  ),
)
const figureStyle = computed<Record<string, string | undefined>>(() => {
  const margins: Record<ImageAlignment, string> = {
    left: '0 auto 0 0',
    center: '0 auto',
    right: '0 0 0 auto',
  }

  return {
    width: imageWidth.value ? `${imageWidth.value}px` : 'fit-content',
    maxWidth: '100%',
    margin: margins[alignment.value],
  }
})

watch(previewOpen, (open) => {
  if (open) window.addEventListener('keydown', handlePreviewKeydown)
  else window.removeEventListener('keydown', handlePreviewKeydown)
})

watch(
  () => props.node.attrs.caption,
  (value) => {
    if (!editingCaption.value) captionDraft.value = String(value || '')
  },
  { immediate: true },
)

function handleSetAlignment(nextAlignment: ImageAlignment): void {
  props.updateAttributes({ alignment: nextAlignment })
}

function handleResetWidth(): void {
  props.updateAttributes({ width: null })
}

function handleCaptionInput(event: Event): void {
  captionDraft.value = (event.target as HTMLInputElement).value
}

function handleCaptionBlur(): void {
  editingCaption.value = false
  props.updateAttributes({ caption: captionDraft.value.trim() })
}

function handleResizeMove(event: PointerEvent): void {
  const editorSurface = imageElement.value?.closest<HTMLElement>('.editor-surface')
  const maximumWidth = Math.max(160, editorSurface?.clientWidth ?? 1200)
  const nextWidth = Math.min(
    maximumWidth,
    Math.max(160, Math.round(resizeStartWidth + event.clientX - resizeStartX)),
  )
  props.updateAttributes({ width: nextWidth })
}

function handleResizeEnd(): void {
  resizing.value = false
  window.removeEventListener('pointermove', handleResizeMove)
  window.removeEventListener('pointerup', handleResizeEnd)
}

function handleResizeStart(event: PointerEvent): void {
  event.preventDefault()
  event.stopPropagation()
  if (!imageElement.value) return

  resizeStartX = event.clientX
  resizeStartWidth = imageElement.value.getBoundingClientRect().width
  resizing.value = true
  window.addEventListener('pointermove', handleResizeMove)
  window.addEventListener('pointerup', handleResizeEnd)
}

function handleDelete(): void {
  props.deleteNode()
}

function handlePreviewKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') previewOpen.value = false
}

onBeforeUnmount(() => {
  handleResizeEnd()
  window.removeEventListener('keydown', handlePreviewKeydown)
})
</script>

<template>
  <NodeViewWrapper
    as="div"
    class="image-node"
    :class="{ 'wuyan-heading-folded-content': foldedByHeading }"
    data-drag-handle
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <figure class="image-node__figure" :style="figureStyle">
      <div class="image-node__media">
        <img
          ref="imageElement"
          class="image-node__image"
          :src="node.attrs.src"
          :alt="node.attrs.alt || ''"
          draggable="false"
          title="双击预览图片"
          @dblclick.prevent="previewOpen = true"
        />

        <div
          v-if="controlsVisible"
          class="image-node__toolbar"
          contenteditable="false"
          role="toolbar"
          aria-label="图片操作"
        >
          <button
            v-for="option in (['left', 'center', 'right'] as ImageAlignment[])"
            :key="option"
            class="image-node__action"
            :class="{ 'image-node__action--active': alignment === option }"
            type="button"
            :aria-label="`${option === 'left' ? '左' : option === 'center' ? '居中' : '右'}对齐`"
            :title="`${option === 'left' ? '左' : option === 'center' ? '居中' : '右'}对齐`"
            @mousedown.prevent
            @click.stop="handleSetAlignment(option)"
          >
            <span class="material-symbols-outlined" aria-hidden="true">
              {{ option === 'left' ? 'format_align_left' : option === 'center' ? 'format_align_center' : 'format_align_right' }}
            </span>
          </button>
          <button
            class="image-node__action"
            type="button"
            aria-label="恢复自适应宽度"
            title="恢复自适应宽度"
            @mousedown.prevent
            @click.stop="handleResetWidth"
          >
            <span class="material-symbols-outlined" aria-hidden="true">fit_screen</span>
          </button>
          <button
            class="image-node__action image-node__action--danger"
            type="button"
            aria-label="删除图片"
            title="删除图片"
            @mousedown.prevent
            @click.stop="handleDelete"
          >
            <span class="material-symbols-outlined" aria-hidden="true">delete</span>
          </button>
        </div>

        <button
          v-if="controlsVisible"
          class="image-node__resize"
          type="button"
          aria-label="拖动调整图片大小"
          title="拖动调整图片大小"
          @pointerdown="handleResizeStart"
        >
          <span class="material-symbols-outlined" aria-hidden="true">south_east</span>
        </button>
      </div>

      <figcaption
        v-if="captionDraft || controlsVisible"
        class="image-node__caption"
        contenteditable="false"
      >
        <label>
          <span class="sr-only">图片注释</span>
          <input
            :value="captionDraft"
            type="text"
            placeholder="添加图片注释"
            @focus="editingCaption = true"
            @blur="handleCaptionBlur"
            @input="handleCaptionInput"
            @keydown.stop
          />
        </label>
      </figcaption>
    </figure>
  </NodeViewWrapper>

  <Teleport to="body">
    <div
      v-if="previewOpen"
      class="image-preview"
      role="dialog"
      aria-modal="true"
      aria-label="图片预览"
      @mousedown.self="previewOpen = false"
    >
      <button
        class="image-preview__close"
        type="button"
        aria-label="关闭图片预览"
        @click="previewOpen = false"
      >
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>
      <img :src="node.attrs.src" :alt="node.attrs.alt || ''" />
    </div>
  </Teleport>
</template>

<style scoped>
.image-node {
  margin: 1.5rem 0;
}

.image-node__figure {
  display: block;
}

.image-node__media {
  position: relative;
  line-height: 0;
}

.image-node__image {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  border: 2px solid var(--color-primary);
  user-select: none;
}

.image-node__toolbar {
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 0;
  z-index: 5;
  display: flex;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
}

.image-node__action {
  display: inline-flex;
  width: 2.25rem;
  height: 2.25rem;
  align-items: center;
  justify-content: center;
  border-right: 1px solid var(--color-primary);
  color: var(--color-primary);
}

.image-node__action:last-child {
  border-right: 0;
}

.image-node__action:hover,
.image-node__action:focus-visible,
.image-node__action--active {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.image-node__action:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 2px;
}

.image-node__action--danger:hover,
.image-node__action--danger:focus-visible {
  background: var(--color-error);
  color: var(--color-on-error);
}

.image-node__action .material-symbols-outlined,
.image-node__resize .material-symbols-outlined {
  font-size: 1.125rem;
}

.image-node__caption input {
  min-width: 0;
  flex: 1;
  background: transparent;
  color: inherit;
  outline: none;
}

.image-node__caption input::placeholder {
  color: var(--color-outline);
}

.image-node__resize {
  position: absolute;
  right: 0;
  bottom: 0;
  display: inline-flex;
  width: 2.25rem;
  height: 2.25rem;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
  color: var(--color-primary);
  cursor: nwse-resize;
}

.image-node__resize:hover,
.image-node__resize:focus-visible {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.image-node__caption {
  border: 2px solid var(--color-primary);
  border-top: 0;
  padding: 0.625rem 0.75rem;
  color: var(--color-on-surface-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.5;
  text-align: left;
}

.image-node__caption label,
.image-node__caption input {
  display: block;
  width: 100%;
}

.image-preview {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4px solid var(--color-primary);
  background: var(--color-background);
  padding: 4rem;
}

.image-preview img {
  max-width: 100%;
  max-height: 100%;
  border: 2px solid var(--color-primary);
  object-fit: contain;
}

.image-preview__close {
  position: absolute;
  top: 1.5rem;
  right: 1.5rem;
  display: inline-flex;
  border: 2px solid var(--color-primary);
  padding: 0.5rem;
  color: var(--color-primary);
}

.image-preview__close:hover,
.image-preview__close:focus-visible {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.image-preview__close:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 4px;
}

@media (max-width: 640px) {
  .image-preview {
    padding: 1rem;
  }
}
</style>
