<script setup lang="ts">
import { useRouter } from 'vue-router'

import PageIdentity from '@/components/PageIdentity'

import type { TopBarEmits, TopBarProps } from '../type'

const props = withDefaults(defineProps<TopBarProps>(), {
  pageName: '首页',
  pageDescription: '发现有趣的东西',
})
const emit = defineEmits<TopBarEmits>()

const router = useRouter()

function handleSearchInput(event: Event): void {
  const target = event.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleOpenMessages(): void {
  void router.push({ name: 'messages' })
}
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b-4 border-primary bg-background px-4 sm:px-8"
  >
    <div class="flex min-w-0 items-center gap-3 sm:gap-4">
      <button
        class="flex shrink-0 border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
        type="button"
        aria-label="打开导航菜单"
        @click="handleToggleNavigation"
      >
        <span class="material-symbols-outlined" aria-hidden="true">menu</span>
      </button>

      <PageIdentity
        :name="props.pageName"
        :description="props.pageDescription"
      />
    </div>

    <div class="flex shrink-0 items-center gap-2 sm:gap-4">
      <label class="relative block">
        <span class="sr-only">搜索文章</span>
        <input
          :value="props.modelValue"
          class="w-38 border-2 border-primary bg-transparent py-2 pr-9 pl-3 font-body text-xs text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none sm:w-64 sm:px-4 sm:pr-10 sm:text-sm"
          type="search"
          placeholder="搜索文章..."
          @input="handleSearchInput"
        />
        <span
          class="material-symbols-outlined pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-lg text-on-surface-variant sm:right-3 sm:text-xl"
          aria-hidden="true"
        >
          search
        </span>
      </label>

      <button
        class="hidden border-2 border-transparent p-2 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary sm:flex"
        type="button"
        aria-label="查看通知"
        @click="handleOpenMessages"
      >
        <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
</style>
