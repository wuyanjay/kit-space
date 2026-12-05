<script setup lang="ts">
import type { SettingCardContentProps } from '../../type'

withDefaults(defineProps<SettingCardContentProps>(), {
  mode: 'preview',
})
</script>

<template>
  <button
    class="flex w-full items-center justify-between border-2 border-primary p-4 text-left font-mono text-sm text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
    type="button"
  >
    <span>阅读品牌宣言</span>
    <span class="material-symbols-outlined" aria-hidden="true">
      arrow_forward
    </span>
  </button>
</template>

<style scoped>
</style>
