<script setup lang="ts">
import { ref } from 'vue'

import type { SettingCardContentProps } from '../../type'

withDefaults(defineProps<SettingCardContentProps>(), {
  mode: 'preview',
})

const isProfilePublic = ref(true)

function handleToggleProfileVisibility(): void {
  isProfilePublic.value = !isProfilePublic.value
}
</script>

<template>
  <div class="flex items-center justify-between border-b-2 border-outline-variant py-3">
    <span class="font-headline text-sm font-bold">公开个人资料</span>
    <button
      :class="[
        'flex h-7 w-14 items-center border-2 border-primary px-1 transition-colors focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary',
        isProfilePublic
          ? 'justify-end bg-primary'
          : 'justify-start bg-background',
      ]"
      type="button"
      role="switch"
      :aria-checked="isProfilePublic"
      aria-label="公开个人资料"
      @click="handleToggleProfileVisibility"
    >
      <span
        :class="[
          'h-4 w-4',
          isProfilePublic ? 'bg-background' : 'bg-primary',
        ]"
        aria-hidden="true"
      ></span>
    </button>
  </div>
</template>

<style scoped>
</style>
