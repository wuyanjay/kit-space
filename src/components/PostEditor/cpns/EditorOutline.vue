<script setup lang="ts">
import type { EditorOutlineEmits, EditorOutlineProps } from '../type'

defineProps<EditorOutlineProps>()
const emit = defineEmits<EditorOutlineEmits>()
</script>

<template>
  <aside
    v-if="open"
    class="editor-side-panel border-4 border-primary bg-surface-container-lowest"
    aria-label="文章大纲"
  >
    <div class="flex items-center justify-between border-b-2 border-primary px-5 py-4">
      <div>
        <h2 class="font-headline text-xl font-extrabold text-primary">文章大纲</h2>
      </div>
      <button
        class="border-2 border-primary p-1 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
        type="button"
        aria-label="关闭文章大纲"
        @click="emit('close')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">close</span>
      </button>
    </div>

    <nav class="overflow-y-auto p-3" aria-label="博客标题导航">
      <p v-if="items.length === 0" class="p-3 text-sm leading-6 text-on-surface-variant">
        添加一级至三级标题后，大纲会在这里自动生成。
      </p>
      <button
        v-for="item in items"
        :key="item.id"
        class="block w-full border-l-2 px-3 py-2 text-left font-headline text-sm transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary"
        :class="[
          item.id === activeId
            ? 'border-primary bg-primary text-on-primary'
            : 'border-outline-variant text-on-surface-variant',
          item.level === 2 ? 'pl-6' : item.level === 3 ? 'pl-9' : '',
        ]"
        type="button"
        @click="emit('jump', item.id)"
      >
        {{ item.text }}
      </button>
    </nav>
  </aside>
</template>

<style scoped>
.editor-side-panel {
  position: sticky;
  top: 196px;
  height: calc(100vh - 228px);
  min-height: 32rem;
  overflow-y: auto;
}

@media (max-width: 1279px) {
  .editor-side-panel {
    position: static;
    height: auto;
    min-height: 0;
  }
}
</style>
