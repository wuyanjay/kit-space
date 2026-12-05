export type BaseDropdownValue = string

export interface BaseDropdownOption {
  id: BaseDropdownValue
  label: string
  description?: string
  disabled?: boolean
}

export interface BaseDropdownProps {
  modelValue: BaseDropdownValue
  options: BaseDropdownOption[]
  label: string
  placeholder?: string
  icon?: string
  disabled?: boolean
  compact?: boolean
  emptyText?: string
}

export interface BaseDropdownEmits {
  'update:modelValue': [value: BaseDropdownValue]
  change: [option: BaseDropdownOption]
  open: []
  close: []
}
