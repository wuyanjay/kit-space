<script setup lang="ts">
import { computed } from 'vue'

import type { RankingHeroEmits, RankingHeroProps } from '../type'

const props = defineProps<RankingHeroProps>()
const emit = defineEmits<RankingHeroEmits>()

const primaryPost = computed(() => props.posts[0])
const secondaryPosts = computed(() => props.posts.slice(1, 3))

function handleSelect(postId: string): void {
  emit('select', postId)
}

function handleKeydown(event: KeyboardEvent, postId: string): void {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleSelect(postId)
  }
}
</script>

<template>
  <section
    v-if="primaryPost"
    class="ranking-hero grid border-4 border-primary bg-primary lg:grid-cols-12"
    aria-label="当前热度前三的文章"
  >
    <article
      class="hero-primary group relative min-w-0 cursor-pointer overflow-hidden bg-background focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary lg:col-span-7"
      tabindex="0"
      role="link"
      :aria-label="`第一名：${primaryPost.title}`"
      @click="handleSelect(primaryPost.id)"
      @keydown="handleKeydown($event, primaryPost.id)"
    >
      <img
        v-if="primaryPost.cover"
        class="absolute inset-0 h-full w-full object-cover grayscale transition-transform duration-300 group-hover:scale-105"
        :src="primaryPost.cover"
        :alt="primaryPost.coverAlt || primaryPost.title"
      />

      <span
        class="absolute top-0 left-0 flex h-16 w-16 items-center justify-center bg-primary font-headline text-4xl font-extrabold text-on-primary sm:h-20 sm:w-20 sm:text-5xl"
        aria-label="排名第一"
      >
        01
      </span>

      <div class="hero-primary__content absolute inset-x-0 bottom-0 border-t-2 border-primary bg-background p-5 transition-colors group-hover:bg-primary group-hover:text-on-primary sm:p-6">
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <span class="border-2 border-current bg-primary px-2.5 py-0.5 font-headline text-xs font-bold tracking-tight uppercase text-on-primary group-hover:bg-background group-hover:text-primary">
            {{ primaryPost.tag }}
          </span>
          <span class="border-2 border-current px-2.5 py-0.5 font-headline text-xs font-bold tracking-tight uppercase text-current">
            {{ primaryPost.views }} VIEWS
          </span>
        </div>
        <h2 class="line-clamp-2 font-headline text-2xl font-extrabold leading-tight text-current sm:text-3xl">
          {{ primaryPost.title }}
        </h2>
        <p class="mt-2 font-body text-xs opacity-75 sm:text-sm">
          {{ primaryPost.author }}
        </p>
      </div>
    </article>

    <div class="grid min-w-0 bg-primary lg:col-span-5 lg:grid-rows-2">
      <article
        v-for="post in secondaryPosts"
        :key="post.id"
        class="group flex cursor-pointer flex-col justify-between bg-background p-5 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary sm:p-6"
        tabindex="0"
        role="link"
        :aria-label="`第 ${post.rank} 名：${post.title}`"
        @click="handleSelect(post.id)"
        @keydown="handleKeydown($event, post.id)"
      >
        <header class="flex items-center justify-between gap-3">
          <span class="font-headline text-3xl font-extrabold leading-none text-current">
            {{ String(post.rank).padStart(2, '0') }}
          </span>
          <div class="flex items-center gap-2">
            <span class="border-2 border-current px-2 py-0.5 font-headline text-xs font-bold tracking-tight uppercase">
              #{{ post.tag }}
            </span>
            <span class="font-headline text-xs font-bold tracking-tight uppercase opacity-75">
              {{ post.views }} VIEWS
            </span>
          </div>
        </header>

        <div class="mt-4">
          <h2 class="line-clamp-2 font-headline text-xl font-bold leading-snug text-current sm:text-2xl">
            {{ post.title }}
          </h2>
          <p class="mt-2 font-body text-xs text-current opacity-70 sm:text-sm">
            {{ post.author }}
          </p>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.ranking-hero {
  gap: 2px;
}

.hero-primary {
  min-height: 21rem;
}

@media (min-width: 640px) {
  .hero-primary {
    min-height: 24rem;
  }
}
</style>
