<script setup lang="ts">
import { RouterLink } from 'vue-router'

import type { BrandMarkEmits, BrandMarkProps } from '../type'

const props = withDefaults(defineProps<BrandMarkProps>(), {
  to: '/home',
  align: 'center',
})

const emit = defineEmits<BrandMarkEmits>()

function handleClick(): void {
  emit('click')
}
</script>

<template>
  <RouterLink
    class="brand-mark inline-flex max-w-full flex-nowrap items-baseline gap-2 whitespace-nowrap font-headline font-extrabold tracking-tight focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
    :class="props.align === 'start' ? 'justify-start' : 'justify-center'"
    :to="props.to"
    aria-label="无言 WUYAN"
    @click="handleClick"
  >
    <span
      class="shrink-0 text-4xl leading-none text-primary sm:text-5xl"
      aria-hidden="true"
    >
      无言
    </span>
    <span
      class="brand-mark__en shrink-0 font-display text-base font-extrabold uppercase leading-none tracking-tight text-primary sm:text-xl"
      aria-hidden="true"
    >
      WUYAN
    </span>
  </RouterLink>
</template>

<style scoped>
.brand-mark__en {
  font-family: "Bricolage Grotesque", sans-serif;
  font-optical-sizing: none;
  font-variation-settings:
    "opsz" 96,
    "wdth" 100;
}
</style>
