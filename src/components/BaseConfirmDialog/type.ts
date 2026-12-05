export interface BaseConfirmDialogProps {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  destructive?: boolean
}

export interface BaseConfirmDialogEmits {
  confirm: []
  cancel: []
}
