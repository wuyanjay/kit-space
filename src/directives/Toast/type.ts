import type { ToastType } from '@/components/ToastHost'

export interface ToastOptions {
  message: string
  type?: ToastType
  duration?: number
}

export type ToastDirectiveValue = string | ToastOptions
