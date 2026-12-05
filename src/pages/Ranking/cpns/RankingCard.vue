<script setup lang="ts">
import type { RankingCardEmits, RankingCardProps } from '../type'

const props = defineProps<RankingCardProps>()
const emit = defineEmits<RankingCardEmits>()

function handleSelect(): void {
  emit('select', props.post.id)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleSelect()
  }
}
</script>

<template>
  <article
    class="group flex min-h-44 cursor-pointer flex-col justify-between bg-background p-5 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary sm:p-6"
    tabindex="0"
    role="link"
    :aria-label="`第 ${props.post.rank} 名：${props.post.title}`"
    @click="handleSelect"
    @keydown="handleKeydown"
  >
    <div>
      <header class="mb-3 flex items-center justify-between gap-3">
        <span class="border-b-2 border-current font-headline text-2xl font-extrabold leading-none text-current">
          {{ String(props.post.rank).padStart(2, '0') }}
        </span>
        <span class="border-2 border-current px-2 py-0.5 font-headline text-xs font-bold tracking-tight uppercase text-current">
          #{{ props.post.tag }}
        </span>
      </header>

      <h3 class="line-clamp-2 font-headline text-lg font-bold leading-snug text-current group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-xl">
        {{ props.post.title }}
      </h3>
    </div>

    <footer class="mt-4 flex items-center justify-between gap-3 border-t-2 border-outline-variant pt-3 text-xs group-hover:border-background/30">
      <span class="truncate font-body text-current opacity-80">
        {{ props.post.author }}
      </span>
      <span class="shrink-0 font-headline font-bold tracking-tight uppercase text-current">
        {{ props.post.views }} VIEWS
      </span>
    </footer>
  </article>
</template>

<style scoped>
</style>
