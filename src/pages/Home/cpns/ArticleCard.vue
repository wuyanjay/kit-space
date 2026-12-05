<script setup lang="ts">
import type { ArticleCardEmits, ArticleCardProps } from '../type'

const props = defineProps<ArticleCardProps>()
const emit = defineEmits<ArticleCardEmits>()

function handleSelect(): void {
  emit('select', props.article.id)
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
    :class="[
      'article-card flex cursor-pointer flex-col gap-6 p-6 transition-colors focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary sm:p-8',
      props.article.featured
        ? 'bg-primary text-on-primary hover:bg-surface-bright hover:text-primary lg:col-span-2'
        : 'bg-background text-primary hover:bg-surface-container-low',
    ]"
    tabindex="0"
    role="link"
    :aria-labelledby="`article-title-${props.article.id}`"
    @click="handleSelect"
    @keydown="handleKeydown"
  >
    <div class="flex items-center gap-4">
      <img
        :class="[
          'h-12 w-12 shrink-0 border-2 object-cover',
          props.article.featured
            ? 'border-on-primary bg-on-primary'
            : 'border-primary bg-primary grayscale',
        ]"
        :src="props.article.author.avatar"
        :alt="props.article.author.avatarAlt"
        width="48"
        height="48"
      />

      <div class="min-w-0 flex-1">
        <p class="truncate font-headline text-sm font-bold">
          {{ props.article.author.name }}
        </p>
        <p class="truncate font-mono text-xs opacity-60">
          {{ props.article.author.handle }}
        </p>
      </div>
    </div>

    <div class="space-y-4">
      <h2
        :id="`article-title-${props.article.id}`"
        :class="[
          'font-headline font-extrabold leading-tight',
          props.article.featured ? 'text-4xl sm:text-5xl' : 'text-3xl',
        ]"
      >
        {{ props.article.title }}
      </h2>

      <p
        :class="[
          'font-body leading-8 opacity-80',
          props.article.featured ? 'text-lg sm:text-xl' : 'line-clamp-3 text-base',
        ]"
      >
        {{ props.article.excerpt }}
      </p>
    </div>

    <div class="mt-auto flex flex-wrap gap-2 pt-6">
      <span
        v-for="(tag, tagIndex) in props.article.tags"
        :key="tag"
        :class="[
          'border-2 px-2.5 py-1 font-headline text-xs font-bold tracking-tight uppercase',
          props.article.featured
            ? tagIndex === 0
              ? 'border-on-primary bg-on-primary text-primary'
              : 'border-on-primary text-on-primary'
            : tagIndex === 0
              ? 'border-primary bg-primary text-on-primary'
              : 'border-primary text-primary',
        ]"
      >
        {{ tag }}
      </span>
    </div>

    <div
      v-if="props.article.featured"
      class="flex flex-col justify-between gap-4 border-t-2 border-on-primary pt-4 font-mono text-sm font-bold sm:flex-row sm:items-center"
    >
      <span>FEATURED ARTICLE</span>
      <span>// EST. 2024 //</span>
    </div>

    <div
      v-else
      class="flex items-center justify-between border-t-2 border-primary pt-4 font-mono text-xs opacity-60"
    >
      <time :datetime="props.article.publishedAt">{{ props.article.publishedAt }}</time>
      <span>READ: {{ props.article.readTime }}</span>
    </div>
  </article>
</template>

<style scoped>
.article-card {
  min-width: 0;
}
</style>
