<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

import type {
  BaseConfirmDialogEmits,
  BaseConfirmDialogProps,
} from '../type'

const props = withDefaults(defineProps<BaseConfirmDialogProps>(), {
  confirmLabel: '确认',
  cancelLabel: '取消',
  busy: false,
  destructive: false,
})
const emit = defineEmits<BaseConfirmDialogEmits>()

const cancelButton = ref<HTMLButtonElement | null>(null)
let previousBodyOverflow = ''

function handleCancel(): void {
  if (!props.busy) emit('cancel')
}

function handleConfirm(): void {
  if (!props.busy) emit('confirm')
}

function handleDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') handleCancel()
}

onMounted(() => {
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', handleDocumentKeydown)
  void nextTick(() => cancelButton.value?.focus())
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousBodyOverflow
  document.removeEventListener('keydown', handleDocumentKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="base-confirm-dialog__backdrop fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-8"
      role="presentation"
      @pointerdown.self="handleCancel"
    >
      <section
        class="w-full max-w-xl border-4 border-primary bg-background text-primary"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <header class="flex items-center justify-between gap-4 border-b-2 border-primary p-5 sm:p-6">
          <div>
            <h2 id="confirm-dialog-title" class="font-headline text-3xl font-extrabold">
              {{ title }}
            </h2>
          </div>
          <button
            class="flex shrink-0 border-2 border-primary p-2 text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            aria-label="关闭确认框"
            :disabled="busy"
            @click="handleCancel"
          >
            <span class="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </header>

        <p id="confirm-dialog-message" class="p-5 text-base leading-7 text-on-background sm:p-6">
          {{ message }}
        </p>

        <footer class="grid grid-cols-2 border-t-2 border-primary">
          <button
            ref="cancelButton"
            class="border-r-2 border-primary px-4 py-4 font-headline font-bold text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            :disabled="busy"
            @click="handleCancel"
          >
            {{ cancelLabel }}
          </button>
          <button
            class="px-4 py-4 font-headline font-bold hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            :class="destructive ? 'text-error' : 'text-primary'"
            type="button"
            :disabled="busy"
            @click="handleConfirm"
          >
            {{ busy ? '正在处理…' : confirmLabel }}
          </button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.base-confirm-dialog__backdrop {
  background: rgb(0 0 0 / 78%);
}
</style>
