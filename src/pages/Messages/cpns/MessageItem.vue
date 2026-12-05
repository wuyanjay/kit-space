<script setup lang="ts">
import type { MessageItemEmits, MessageItemProps } from '../type'

const props = defineProps<MessageItemProps>()
const emit = defineEmits<MessageItemEmits>()

function handleAction(actionId: string): void {
  emit('action', props.message.id, actionId)
}

function handleMarkRead(): void {
  emit('mark-read', props.message.id)
}
</script>

<template>
  <article
    class="group border-b-2 border-primary bg-surface-container-lowest px-5 py-4 text-primary transition-colors hover:bg-primary hover:text-on-primary sm:px-6 sm:py-5"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 items-center gap-2.5">
        <button
          class="flex h-3 w-3 shrink-0 border-2 border-current focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current"
          :class="props.message.unread ? 'bg-current' : 'bg-transparent opacity-40'"
          type="button"
          :aria-label="props.message.unread ? '标记为已读' : '当前消息已读'"
          :disabled="!props.message.unread"
          @click="handleMarkRead"
        />
        <span class="shrink-0 border-2 border-current px-2 py-0.5 font-headline text-xs font-bold tracking-tight uppercase">
          {{ props.message.code }}
        </span>
        <h2 class="truncate font-headline text-lg font-bold leading-snug sm:text-xl">
          {{ props.message.title }}
        </h2>
      </div>
      <time class="shrink-0 font-mono text-xs opacity-60">
        {{ props.message.createdAt }}
      </time>
    </header>

    <div class="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <p class="line-clamp-2 max-w-3xl font-body text-sm leading-6 opacity-80 sm:text-base">
        {{ props.message.content }}
      </p>

      <div v-if="props.message.actions.length" class="flex shrink-0 flex-wrap gap-2">
        <button
          v-for="action in props.message.actions"
          :key="action.id"
          :class="[
            'border-2 border-current px-3.5 py-1.5 font-headline text-xs font-bold transition-colors focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current',
            action.primary
              ? 'bg-primary text-on-primary group-hover:bg-background group-hover:text-primary'
              : 'bg-transparent text-current hover:bg-primary hover:text-on-primary group-hover:hover:bg-background group-hover:hover:text-primary',
          ]"
          type="button"
          @click="handleAction(action.id)"
        >
          {{ action.label }}
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
</style>
