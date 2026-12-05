<script setup lang="ts">
import { toastItems, removeToast } from '@/directives/Toast'

function getToastLabel(type: 'success' | 'error' | 'info'): string {
  if (type === 'success') return '成功'
  if (type === 'error') return '错误'
  return '提示'
}
</script>

<template>
  <Teleport to="body">
    <div
      class="toast-stack"
      aria-live="polite"
      aria-atomic="false"
    >
      <div
        v-for="toast in toastItems"
        :key="toast.id"
        class="toast-item"
        :class="{ 'toast-item--error': toast.type === 'error' }"
        :role="toast.type === 'error' ? 'alert' : 'status'"
      >
        <div class="min-w-0 flex-1">
          <p class="toast-item__label">{{ getToastLabel(toast.type) }}</p>
          <p class="toast-item__message">{{ toast.message }}</p>
        </div>
        <button
          class="toast-item__close"
          type="button"
          aria-label="关闭提示"
          @click="removeToast(toast.id)"
        >
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  right: 1.5rem;
  bottom: 1.5rem;
  z-index: 100;
  display: flex;
  width: min(34rem, calc(100vw - 2rem));
  flex-direction: column;
  gap: 0.5rem;
  pointer-events: none;
}

.toast-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  border: 4px solid var(--color-primary);
  background: var(--color-background);
  padding: 1rem;
  color: var(--color-primary);
  pointer-events: auto;
}

.toast-item--error {
  border-color: var(--color-error);
  color: var(--color-error);
}

.toast-item__label {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
}

.toast-item__message {
  margin-top: 0.375rem;
  font-family: var(--font-body);
  font-size: 0.875rem;
  line-height: 1.6;
}

.toast-item__close {
  display: inline-flex;
  flex-shrink: 0;
  border: 2px solid currentColor;
  padding: 0.125rem;
  color: inherit;
}

.toast-item__close:hover,
.toast-item__close:focus-visible {
  background: currentColor;
  color: var(--color-background);
}

.toast-item__close:focus-visible {
  outline: 4px solid currentColor;
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .toast-stack {
    right: 1rem;
    bottom: 1rem;
    left: 1rem;
    width: auto;
  }
}
</style>
