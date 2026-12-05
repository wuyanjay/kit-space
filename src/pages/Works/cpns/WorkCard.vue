<script setup lang="ts">
import { computed } from 'vue'

import type { WorkCardEmits, WorkCardProps } from '../type'

const props = withDefaults(defineProps<WorkCardProps>(), {
  isDeleting: false,
  isOwner: true,
})
const emit = defineEmits<WorkCardEmits>()

const statusLabel = computed(() => {
  if (props.work.status === 'published') {
    return '已发布'
  }

  return '草稿'
})

const statusClass = computed(() =>
  props.work.status === 'published'
    ? 'border-primary bg-primary text-on-primary group-hover:border-background group-hover:bg-background group-hover:text-primary group-focus-within:border-background group-focus-within:bg-background group-focus-within:text-primary group-active:border-background group-active:bg-background group-active:text-primary'
    : 'border-primary bg-background text-primary group-hover:border-background group-hover:bg-primary group-hover:text-on-primary group-focus-within:border-background group-focus-within:bg-primary group-focus-within:text-on-primary',
)

function handleEdit(): void {
  emit('edit', props.work.id)
}

function handleView(): void {
  emit('view', props.work.id)
}

function handleDelete(): void {
  if (props.isDeleting) {
    return
  }

  emit('delete', props.work.id)
}

function formatCount(count: number): string {
  return new Intl.NumberFormat('zh-CN', {
    notation: count >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(count)
}

function handleCardKeydown(event: KeyboardEvent): void {
  if (event.target !== event.currentTarget) {
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleView()
  }
}
</script>

<template>
  <article
    class="group flex min-h-96 cursor-pointer flex-col bg-background text-primary transition-colors hover:bg-primary hover:text-on-primary hover:outline-2 hover:outline-inset hover:outline-background focus-within:bg-primary focus-within:text-on-primary focus-within:outline-2 focus-within:outline-inset focus-within:outline-background focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary"
    tabindex="0"
    @click="handleView"
    @keydown="handleCardKeydown"
  >
    <div
      v-if="props.work.cover"
      class="aspect-video overflow-hidden border-b-2 border-primary group-hover:border-background group-focus-within:border-background"
    >
      <img
        class="h-full w-full object-cover"
        :src="props.work.cover"
        :alt="props.work.coverAlt ?? `《${props.work.title}》封面`"
      />
    </div>

    <div
      v-else
      class="flex aspect-video items-center justify-center border-b-2 border-primary bg-surface-container-highest group-hover:border-background group-hover:bg-primary group-focus-within:border-background group-focus-within:bg-primary"
      aria-label="当前作品尚未设置封面"
    >
      <span class="material-symbols-outlined text-6xl text-on-surface-variant group-hover:text-on-primary group-focus-within:text-on-primary" aria-hidden="true">
        image
      </span>
    </div>

    <div class="flex flex-1 flex-col p-6 sm:p-8">
      <header class="mb-6 flex items-start justify-between gap-4">
        <span :class="['border-2 px-3 py-1 font-headline text-xs font-bold tracking-tight', statusClass]">
          {{ statusLabel }}
        </span>

        <div
          v-if="props.isOwner"
          class="flex gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <button
            class="flex border-2 border-transparent p-2 text-current transition-colors hover:border-background hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-background"
            type="button"
            :aria-label="`编辑《${props.work.title}》`"
            @click.stop="handleEdit"
          >
            <span class="material-symbols-outlined" aria-hidden="true">edit</span>
          </button>
          <button
            class="flex border-2 border-transparent p-2 text-current transition-colors hover:border-error hover:bg-error hover:text-on-error focus-visible:outline-4 focus-visible:outline-error disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            :disabled="props.isDeleting"
            :aria-label="`删除《${props.work.title}》`"
            @click.stop="handleDelete"
          >
            <span class="material-symbols-outlined" aria-hidden="true">
              {{ props.isDeleting ? 'progress_activity' : 'delete' }}
            </span>
          </button>
        </div>
      </header>

      <h2 class="font-headline text-2xl font-bold leading-tight text-current">
        {{ props.work.title }}
      </h2>
      <p
        class="mt-4 line-clamp-3 font-body text-base leading-7 text-current opacity-80"
        :class="{ italic: props.work.status === 'draft' }"
      >
        {{ props.work.excerpt }}
      </p>

      <ul v-if="props.work.tags?.length" class="mt-6 flex flex-wrap gap-2" aria-label="作品标签">
        <li
          v-for="tag in props.work.tags"
          :key="tag"
          class="border-2 border-current px-2.5 py-1 font-headline text-xs font-bold tracking-tight uppercase"
        >
          #{{ tag }}
        </li>
      </ul>

      <footer class="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
        <span class="font-mono text-xs text-current opacity-70">
          {{ props.work.publishedAt ?? props.work.lastEdited }}
        </span>

        <div v-if="props.work.status === 'published'" class="flex items-center gap-4 text-current">
          <span class="flex items-center gap-1 font-mono text-xs">
            <span class="material-symbols-outlined text-base" aria-hidden="true">visibility</span>
            {{ formatCount(props.work.views) }}
          </span>
          <span class="flex items-center gap-1 font-mono text-xs">
            <span class="material-symbols-outlined text-base" aria-hidden="true">chat_bubble</span>
            {{ formatCount(props.work.comments) }}
          </span>
        </div>

        <button
          v-else-if="props.isOwner"
          class="font-headline text-sm font-bold text-current hover:underline hover:decoration-4 hover:underline-offset-4 focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-current"
          type="button"
          @click.stop="handleEdit"
        >
          继续撰写 →
        </button>
      </footer>
    </div>
  </article>
</template>

<style scoped>
</style>
