<script setup lang="ts">
import PageIdentity from '@/components/PageIdentity'

import type {
  SectionPlaceholderEmits,
  SectionPlaceholderProps,
} from '../type'

const props = defineProps<SectionPlaceholderProps>()
const emit = defineEmits<SectionPlaceholderEmits>()

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}
</script>

<template>
  <div class="min-w-0">
    <header
      class="sticky top-0 z-30 flex h-20 items-center gap-4 border-b-4 border-primary bg-background px-4 sm:px-8"
    >
      <button
        class="flex border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
        type="button"
        aria-label="打开导航菜单"
        @click="handleToggleNavigation"
      >
        <span class="material-symbols-outlined" aria-hidden="true">menu</span>
      </button>

      <PageIdentity
        :name="props.title"
        :description="props.pageDescription"
      />
    </header>

    <main class="p-4 sm:p-8">
      <section class="border-4 border-primary p-8 sm:p-16">
        <div
          class="flex h-16 w-16 items-center justify-center bg-primary text-on-primary"
        >
          <span class="material-symbols-outlined text-3xl" aria-hidden="true">
            {{ props.icon }}
          </span>
        </div>
        <p class="mt-8 font-mono text-sm text-on-surface-variant">
          {{ props.code }}
        </p>
        <h2 class="mt-4 font-headline text-4xl font-extrabold text-primary sm:text-5xl">
          {{ props.title }}
        </h2>
        <p class="mt-6 max-w-2xl font-body text-lg leading-8 text-on-surface">
          {{ props.description }}
        </p>
      </section>
    </main>
  </div>
</template>

<style scoped>
</style>
