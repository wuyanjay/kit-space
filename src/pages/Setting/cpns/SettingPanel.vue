<script setup lang="ts">
import type { SettingPanelEmits, SettingPanelProps } from '../type'

const props = withDefaults(defineProps<SettingPanelProps>(), {
  invertedIcon: false,
  expandable: false,
})
const emit = defineEmits<SettingPanelEmits>()

function handleActivate(): void {
  if (!props.expandable) {
    return
  }

  emit('activate', props.id)
}

function handleKeydown(event: KeyboardEvent): void {
  if (!props.expandable) {
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleActivate()
  }
}
</script>

<template>
  <article
    :class="[
      'group relative cursor-pointer border-r-4 border-b-4 border-primary bg-background p-6 transition-colors hover:bg-surface-container sm:p-8',
      {
        'setting-panel--expandable': props.expandable,
      },
    ]"
    :role="props.expandable ? 'button' : undefined"
    :tabindex="props.expandable ? 0 : undefined"
    :aria-label="props.expandable ? `展开${props.title}` : undefined"
    @click="handleActivate"
    @keydown="handleKeydown"
  >
    <header class="mb-6 flex items-start justify-between">
      <div
        :class="[
          'flex h-14 w-14 items-center justify-center',
          props.invertedIcon
            ? 'bg-primary text-on-primary'
            : 'border-2 border-primary text-primary',
        ]"
      >
        <span class="material-symbols-outlined" aria-hidden="true">
          {{ props.icon }}
        </span>
      </div>

      <span
        class="font-mono text-sm text-on-surface-variant opacity-50 transition-opacity group-hover:opacity-100"
      >
        {{ props.index }}
      </span>
    </header>

    <h2 class="font-headline text-3xl font-bold text-on-surface">
      {{ props.title }}
    </h2>
    <p class="mt-4 font-body text-base leading-7 text-on-surface-variant">
      {{ props.description }}
    </p>

    <div class="mt-8 flex items-end justify-between gap-6">
      <div class="min-w-0 flex-1">
        <slot />
      </div>

      <span
        v-if="props.expandable"
        class="setting-panel__expand flex h-10 w-10 shrink-0 items-center justify-center border-2 border-primary text-primary transition-transform group-hover:translate-x-1 group-hover:translate-y-1"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined block text-xl leading-none">
          open_in_full
        </span>
      </span>
    </div>
  </article>
</template>

<style scoped>
.setting-panel--expandable:hover .setting-panel__expand {
  background: var(--color-primary);
  color: var(--color-on-primary);
}
</style>
