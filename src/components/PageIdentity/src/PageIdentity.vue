<script setup lang="ts">
import type { PageIdentityProps } from '../type'

const props = defineProps<PageIdentityProps>()
</script>

<template>
  <p class="truncate font-mono text-xs sm:text-sm">
    <span class="font-bold text-primary">{{ props.name }}</span>
    <span class="hidden text-on-surface-variant sm:inline"> / {{ props.description }}</span>
  </p>
</template>

<style scoped>
</style>
