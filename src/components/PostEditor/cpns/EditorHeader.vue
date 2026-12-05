<script setup lang="ts">
import { computed } from 'vue'

import type { EditorHeaderEmits, EditorHeaderProps } from '../type'

const props = withDefaults(defineProps<EditorHeaderProps>(), {
  busy: false,
})

const emit = defineEmits<EditorHeaderEmits>()

const statusText = computed(() => {
  if (props.status === 'saving') return '正在保存'
  if (props.status === 'unsaved') return '有未保存修改'
  return '已同步'
})

const statusIcon = computed(() => {
  if (props.status === 'saving') return 'cloud_sync'
  if (props.status === 'unsaved') return 'cloud_off'
  return 'cloud_done'
})

const statusClass = computed(() =>
  props.status === 'unsaved' ? 'text-error' : 'text-primary',
)

const submitText = computed(() =>
  props.visibility === 'public' ? '发布博客' : '保存草稿',
)
</script>

<template>
  <header
    class="sticky top-0 z-40 flex min-h-20 items-center justify-between border-b-4 border-primary bg-background px-4 sm:px-8"
  >
    <div class="flex min-w-0 items-center gap-3 sm:gap-5">
      <button
        class="flex shrink-0 border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
        type="button"
        aria-label="打开导航菜单"
        @click="emit('toggle-navigation')"
      >
        <span class="material-symbols-outlined" aria-hidden="true">menu</span>
      </button>

      <button
        class="flex shrink-0 items-center gap-1.5 font-mono text-xs uppercase text-on-surface-variant transition-colors hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:gap-2"
        type="button"
        aria-label="返回作品"
        @click="emit('back')"
      >
        <span class="material-symbols-outlined text-base" aria-hidden="true">arrow_back</span>
        <span class="hidden sm:inline">返回作品</span>
      </button>

      <span class="h-6 border-l-2 border-outline-variant sm:h-8" aria-hidden="true"></span>

      <div class="min-w-0">
        <p class="truncate font-headline text-lg font-extrabold text-primary">
          {{ title || '未命名博客' }}
        </p>
        <p
          class="flex items-center gap-1.5 font-mono text-xs uppercase"
          :class="statusClass"
          aria-live="polite"
        >
          <span class="material-symbols-outlined text-base" aria-hidden="true">{{ statusIcon }}</span>
          <span>{{ statusText }} / {{ visibility === 'public' ? '公开' : '私密' }}</span>
        </p>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2 sm:gap-3">
      <button
        class="border-2 border-primary px-3 py-2 font-headline text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:text-outline sm:px-5 sm:text-sm"
        type="button"
        :disabled="busy"
        @click="emit('preview')"
      >
        预览
      </button>
      <button
        class="border-2 border-primary bg-primary px-3 py-2 font-headline text-xs font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:bg-outline disabled:text-surface sm:px-5 sm:text-sm"
        type="button"
        :disabled="busy || status === 'saved'"
        @click="emit('submit')"
      >
        {{ busy ? '处理中' : submitText }}
      </button>
    </div>
  </header>
</template>

<style scoped>
</style>
