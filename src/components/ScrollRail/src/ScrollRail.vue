<script setup lang="ts">
import { computed, ref } from 'vue'

import type { ScrollRailEmits, ScrollRailProps } from '../type'

const props = defineProps<ScrollRailProps>()
const emit = defineEmits<ScrollRailEmits>()

const trackElement = ref<HTMLElement>()
const isDragging = ref(false)
const activePointerId = ref<number>()

const thumbStyle = computed(() => {
  const percentage = Math.min(1, Math.max(0, props.progress)) * 100

  return {
    top: `${percentage}%`,
    transform: `translateY(-${percentage}%)`,
  }
})

function handleScrollToProgress(progress: number): void {
  emit('scroll-to', Math.min(1, Math.max(0, progress)))
}

function handleScrollToPointer(clientY: number): void {
  const track = trackElement.value

  if (!track) {
    return
  }

  const trackRect = track.getBoundingClientRect()
  const thumbHeight = 64
  const travelDistance = Math.max(1, trackRect.height - thumbHeight)
  const pointerOffset = clientY - trackRect.top - thumbHeight / 2

  handleScrollToProgress(pointerOffset / travelDistance)
}

function handlePointerDown(event: PointerEvent): void {
  if (event.button !== 0) {
    return
  }

  const track = trackElement.value

  if (!track) {
    return
  }

  event.preventDefault()
  isDragging.value = true
  activePointerId.value = event.pointerId
  track.setPointerCapture(event.pointerId)
  handleScrollToPointer(event.clientY)
}

function handlePointerMove(event: PointerEvent): void {
  if (!isDragging.value || event.pointerId !== activePointerId.value) {
    return
  }

  event.preventDefault()
  handleScrollToPointer(event.clientY)
}

function handlePointerEnd(event: PointerEvent): void {
  if (event.pointerId !== activePointerId.value) {
    return
  }

  isDragging.value = false
  activePointerId.value = undefined

  if (trackElement.value?.hasPointerCapture(event.pointerId)) {
    trackElement.value.releasePointerCapture(event.pointerId)
  }
}

function handleKeydown(event: KeyboardEvent): void {
  const progressStep = 0.08

  if (event.key === 'ArrowUp' || event.key === 'PageUp') {
    event.preventDefault()
    handleScrollToProgress(props.progress - progressStep)
  }

  if (event.key === 'ArrowDown' || event.key === 'PageDown') {
    event.preventDefault()
    handleScrollToProgress(props.progress + progressStep)
  }

  if (event.key === 'Home') {
    event.preventDefault()
    handleScrollToProgress(0)
  }

  if (event.key === 'End') {
    event.preventDefault()
    handleScrollToProgress(1)
  }
}
</script>

<template>
  <aside
    class="scroll-rail hidden border-l-4 border-primary bg-background py-8 xl:flex"
    aria-hidden="true"
  >
    <div class="flex min-h-0 flex-1 items-center">
      <div
        ref="trackElement"
        class="scroll-track relative h-full max-h-96 w-3 cursor-pointer overflow-hidden bg-outline-variant focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
        role="scrollbar"
        tabindex="0"
        aria-label="页面滚动位置"
        aria-orientation="vertical"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round(props.progress * 100)"
        @keydown="handleKeydown"
        @pointerdown="handlePointerDown"
        @pointermove="handlePointerMove"
        @pointerup="handlePointerEnd"
        @pointercancel="handlePointerEnd"
      >
        <div
          :class="[
            'absolute left-0 h-16 w-3 bg-primary',
            isDragging ? 'cursor-grabbing' : 'cursor-grab',
          ]"
          :style="thumbStyle"
        ></div>
      </div>
    </div>

  </aside>
</template>

<style scoped>
.scroll-rail {
  position: sticky;
  top: 0;
  align-self: start;
  height: 100vh;
  height: 100dvh;
  flex-direction: column;
  align-items: center;
}

.scroll-track {
  touch-action: none;
  user-select: none;
}
</style>
