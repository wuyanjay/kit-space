<script setup lang="ts">
import { EditorContent } from '@tiptap/vue-3'

import type { EditorCanvasEmits, EditorCanvasProps } from '../type'

defineProps<EditorCanvasProps>()
const emit = defineEmits<EditorCanvasEmits>()

function handleTitleInput(event: Event): void {
  emit('update:title', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <article class="border-4 border-primary bg-background">
    <div class="border-b-2 border-primary p-5">
      <label class="sr-only" for="post-title">
        博客标题
      </label>
      <input
        id="post-title"
        class="block h-14 w-full bg-transparent font-headline text-4xl font-extrabold leading-none text-primary outline-none placeholder:text-outline sm:text-5xl"
        type="text"
        maxlength="100"
        placeholder="写下一个值得读完的标题"
        :value="title"
        @input="handleTitleInput"
      />
    </div>

    <div class="editor-surface p-5 sm:p-8">
      <EditorContent :editor="editor ?? undefined" />
    </div>
  </article>
</template>

<style scoped>
.editor-surface :deep(.tiptap) {
  min-height: 560px;
  outline: none;
}

.editor-surface :deep(.tiptap .selectedCell) {
  outline: 2px solid var(--color-primary);
  outline-offset: -4px;
}

.editor-surface :deep(.tiptap .column-resize-handle) {
  position: absolute;
  top: 0;
  right: -2px;
  bottom: -2px;
  width: 4px;
  background: var(--color-primary);
  pointer-events: none;
}

.editor-surface :deep(.tiptap.resize-cursor) {
  cursor: col-resize;
}

.editor-surface :deep(.tiptap .tableWrapper) {
  overflow-x: auto;
}

.editor-surface :deep(.tiptap p.is-editor-empty:first-child::before) {
  float: left;
  height: 0;
  color: var(--color-outline);
  content: attr(data-placeholder);
  pointer-events: none;
}

.editor-surface :deep(.math-inline-node),
.editor-surface :deep(.math-block-node) {
  cursor: pointer;
}

@media (max-width: 640px) {
  .editor-surface :deep(.tiptap) {
    min-height: 420px;
  }
}
</style>
