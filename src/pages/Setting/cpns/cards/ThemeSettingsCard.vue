<script setup lang="ts">
import { ref } from 'vue'

import type { SettingCardContentProps, ThemeMode } from '../../type'

withDefaults(defineProps<SettingCardContentProps>(), {
  mode: 'preview',
})

const activeTheme = ref<ThemeMode>('dark')

const themeOptions: Array<{ label: string; value: ThemeMode }> = [
  { label: '深色', value: 'dark' },
  { label: '浅色', value: 'light' },
  { label: '自动', value: 'auto' },
]

function handleSelectTheme(theme: ThemeMode): void {
  activeTheme.value = theme
}
</script>

<template>
  <div class="grid grid-cols-3 gap-2">
    <button
      v-for="theme in themeOptions"
      :key="theme.value"
      :class="[
        'border-2 border-primary py-2 font-headline text-sm font-bold transition-colors focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
        activeTheme === theme.value
          ? 'bg-primary text-on-primary'
          : 'bg-background text-primary hover:bg-primary hover:text-on-primary',
      ]"
      type="button"
      :aria-pressed="activeTheme === theme.value"
      @click="handleSelectTheme(theme.value)"
    >
      {{ theme.label }}
    </button>
  </div>
</template>

<style scoped>
</style>
