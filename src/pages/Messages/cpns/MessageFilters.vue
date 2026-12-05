<script setup lang="ts">
import {
  messageCategories,
  messageReadFilters,
  messageTimeFilters,
} from '../config'

import type {
  MessageFiltersEmits,
  MessageFiltersProps,
  MessageCategory,
  MessageReadFilter,
  MessageTimeFilter,
} from '../type'

const props = defineProps<MessageFiltersProps>()
const emit = defineEmits<MessageFiltersEmits>()

function handleSelectCategory(value: MessageCategory): void {
  emit('update:category', value)
}

function handleSelectTime(value: MessageTimeFilter): void {
  emit('update:timeFilter', value)
}

function handleSelectRead(value: MessageReadFilter): void {
  emit('update:readFilter', value)
}

function handleMarkAllRead(): void {
  emit('mark-all-read')
}
</script>

<template>
  <aside class="flex h-full flex-col justify-between border-b-4 border-primary bg-background p-4 sm:p-5 lg:border-b-0 lg:p-6">
    <div class="space-y-5">
      <div>
        <div class="mb-2 flex items-center justify-between">
          <h2 class="font-mono text-xs text-on-surface-variant">
            消息分类
          </h2>
          <span
            v-if="props.unreadCount > 0"
            class="border border-primary px-1.5 py-0.5 font-headline text-xs font-bold text-primary"
          >
            {{ props.unreadCount }} 未读
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2 lg:grid-cols-1">
          <button
            v-for="category in messageCategories"
            :key="category.id"
            :class="[
              'border-2 border-primary px-3 py-2 text-center font-headline text-xs font-bold transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary sm:py-2.5 sm:text-sm lg:text-left',
              props.category === category.id
                ? 'bg-primary text-on-primary'
                : 'bg-background text-primary',
            ]"
            type="button"
            :aria-pressed="props.category === category.id"
            @click="handleSelectCategory(category.id)"
          >
            {{ category.label }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <h2 class="mb-2 font-mono text-xs text-on-surface-variant">
            阅读状态
          </h2>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="filter in messageReadFilters"
              :key="filter.id"
              :class="[
                'border-2 border-primary px-2 py-1.5 text-center font-headline text-xs font-bold transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary',
                props.readFilter === filter.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-background text-primary',
              ]"
              type="button"
              :aria-pressed="props.readFilter === filter.id"
              @click="handleSelectRead(filter.id)"
            >
              {{ filter.label.replace('消息', '').replace('状态', '') }}
            </button>
          </div>
        </div>

        <div>
          <h2 class="mb-2 font-mono text-xs text-on-surface-variant">
            时间范围
          </h2>
          <div class="grid grid-cols-3 gap-1.5">
            <button
              v-for="filter in messageTimeFilters"
              :key="filter.id"
              :class="[
                'border-2 border-primary px-2 py-1.5 text-center font-headline text-xs font-bold transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary',
                props.timeFilter === filter.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-background text-primary',
              ]"
              type="button"
              :aria-pressed="props.timeFilter === filter.id"
              @click="handleSelectTime(filter.id)"
            >
              {{ filter.label.replace('时间', '').replace('最近', '') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="props.unreadCount > 0" class="mt-4 border-t-2 border-outline-variant pt-4 lg:mt-6">
      <button
        class="w-full border-2 border-primary bg-background px-4 py-2 font-headline text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
        type="button"
        @click="handleMarkAllRead"
      >
        全部标为已读 ({{ props.unreadCount }})
      </button>
    </div>
  </aside>
</template>

<style scoped>
</style>
