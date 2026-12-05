import { readonly, ref } from 'vue'

import type { ObjectDirective } from 'vue'
import type { ToastItem, ToastType } from '@/components/ToastHost'
import type { ToastDirectiveValue, ToastOptions } from './type'

const items = ref<ToastItem[]>([])
const timers = new Map<number, ReturnType<typeof setTimeout>>()
const bindingValues = new WeakMap<HTMLElement, ToastDirectiveValue>()
let nextToastId = 1

export const toastItems = readonly(items)

export function removeToast(id: number): void {
  const timer = timers.get(id)
  if (timer) clearTimeout(timer)
  timers.delete(id)
  items.value = items.value.filter((item) => item.id !== id)
}

export function showToast(options: ToastOptions): number {
  const id = nextToastId
  nextToastId += 1

  const type: ToastType = options.type ?? 'info'
  items.value = [...items.value, { id, message: options.message, type }]

  const duration = options.duration ?? 4000
  if (duration > 0) {
    timers.set(id, setTimeout(() => removeToast(id), duration))
  }
  return id
}

function normalizeDirectiveValue(value: ToastDirectiveValue): ToastOptions {
  return typeof value === 'string' ? { message: value } : value
}

function handleDirectiveClick(event: Event): void {
  if (!(event.currentTarget instanceof HTMLElement)) return
  const value = bindingValues.get(event.currentTarget)
  if (value) showToast(normalizeDirectiveValue(value))
}

export const toastDirective: ObjectDirective<HTMLElement, ToastDirectiveValue> = {
  mounted(element, binding) {
    bindingValues.set(element, binding.value)
    element.addEventListener('click', handleDirectiveClick)
  },
  updated(element, binding) {
    bindingValues.set(element, binding.value)
  },
  unmounted(element) {
    bindingValues.delete(element)
    element.removeEventListener('click', handleDirectiveClick)
  },
}

export type { ToastDirectiveValue, ToastOptions } from './type'
