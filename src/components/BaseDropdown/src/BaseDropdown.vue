<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import type { ComponentPublicInstance } from 'vue'
import type {
  BaseDropdownEmits,
  BaseDropdownOption,
  BaseDropdownProps,
} from '../type'

const props = withDefaults(defineProps<BaseDropdownProps>(), {
  placeholder: '请选择',
  icon: '',
  disabled: false,
  compact: false,
  emptyText: '暂无可选项',
})

const emit = defineEmits<BaseDropdownEmits>()

const rootElement = ref<HTMLElement | null>(null)
const optionElements = ref<HTMLButtonElement[]>([])
const isOpen = ref(false)
const activeIndex = ref(-1)

const selectedOption = computed(
  () => props.options.find((option) => option.id === props.modelValue) ?? null,
)
const displayLabel = computed(
  () => selectedOption.value?.label ?? props.placeholder,
)

function setOptionElement(
  element: Element | ComponentPublicInstance | null,
  index: number,
): void {
  if (element instanceof HTMLButtonElement) {
    optionElements.value[index] = element
  }
}

function findEnabledIndex(start: number, direction: 1 | -1): number {
  if (!props.options.length) return -1

  for (let offset = 0; offset < props.options.length; offset += 1) {
    const index =
      (start + offset * direction + props.options.length) % props.options.length
    if (!props.options[index]?.disabled) return index
  }
  return -1
}

function focusActiveOption(): void {
  void nextTick(() => optionElements.value[activeIndex.value]?.focus())
}

function handleOpen(): void {
  if (props.disabled || isOpen.value) return

  const selectedIndex = props.options.findIndex(
    (option) => option.id === props.modelValue && !option.disabled,
  )
  activeIndex.value =
    selectedIndex >= 0 ? selectedIndex : findEnabledIndex(0, 1)
  isOpen.value = true
  emit('open')
}

function handleClose(): void {
  if (!isOpen.value) return
  isOpen.value = false
  activeIndex.value = -1
  optionElements.value = []
  emit('close')
}

function handleToggle(): void {
  if (isOpen.value) handleClose()
  else handleOpen()
}

function handleSelect(option: BaseDropdownOption): void {
  if (option.disabled) return
  emit('update:modelValue', option.id)
  emit('change', option)
  handleClose()
}

function handleTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    handleOpen()
    focusActiveOption()
  }
}

function handleOptionKeydown(event: KeyboardEvent): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()

  const direction = event.key === 'ArrowDown' ? 1 : -1
  const start = activeIndex.value + direction
  activeIndex.value = findEnabledIndex(start, direction)
  focusActiveOption()
}

function handleDocumentPointerDown(event: PointerEvent): void {
  if (
    event.target instanceof Node &&
    !rootElement.value?.contains(event.target)
  ) {
    handleClose()
  }
}

function handleDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') handleClose()
}

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) handleClose()
  },
)

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
  document.removeEventListener('keydown', handleDocumentKeydown)
})
</script>

<template>
  <div
    ref="rootElement"
    class="base-dropdown"
    :class="{
      'base-dropdown--compact': compact,
      'base-dropdown--disabled': disabled,
    }"
  >
    <button
      class="base-dropdown__trigger"
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-label="label"
      :disabled="disabled"
      @click="handleToggle"
      @keydown="handleTriggerKeydown"
    >
      <span class="base-dropdown__copy">
        <span
          v-if="icon"
          class="material-symbols-outlined base-dropdown__icon"
          aria-hidden="true"
        >
          {{ icon }}
        </span>
        <span class="base-dropdown__value">{{ displayLabel }}</span>
      </span>
      <span
        class="material-symbols-outlined base-dropdown__chevron"
        :class="{ 'base-dropdown__chevron--open': isOpen }"
        aria-hidden="true"
      >
        keyboard_arrow_down
      </span>
    </button>

    <div
      v-if="isOpen"
      class="base-dropdown__menu"
      role="listbox"
      :aria-label="label"
      @keydown="handleOptionKeydown"
    >
      <p v-if="!options.length" class="base-dropdown__empty">
        {{ emptyText }}
      </p>
      <template v-else>
        <button
          v-for="(option, index) in options"
          :key="option.id"
          :ref="(element) => setOptionElement(element, index)"
          class="base-dropdown__option"
          :class="{
            'base-dropdown__option--selected': option.id === modelValue,
          }"
          type="button"
          role="option"
          :aria-selected="option.id === modelValue"
          :disabled="option.disabled"
          @focus="activeIndex = index"
          @click="handleSelect(option)"
        >
          <span class="min-w-0">
            <span class="base-dropdown__option-label">{{ option.label }}</span>
            <span
              v-if="option.description"
              class="base-dropdown__option-description"
            >
              {{ option.description }}
            </span>
          </span>
          <span
            v-if="option.id === modelValue"
            class="material-symbols-outlined shrink-0 text-lg"
            aria-hidden="true"
          >
            check
          </span>
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.base-dropdown {
  position: relative;
  width: 100%;
  min-width: 11rem;
}

.base-dropdown__trigger {
  display: flex;
  width: 100%;
  min-height: 3rem;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border: 2px solid var(--color-primary);
  background: var(--color-background);
  padding: 0.625rem 1rem;
  color: var(--color-primary);
  font-family: var(--font-headline);
  font-size: 0.875rem;
  font-weight: 700;
  text-align: left;
}

.base-dropdown__trigger:hover:not(:disabled),
.base-dropdown__trigger[aria-expanded='true'] {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.base-dropdown__trigger:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 4px;
}

.base-dropdown__trigger:disabled {
  border-color: var(--color-outline);
  color: var(--color-outline);
}

.base-dropdown__copy {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
}

.base-dropdown__value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.base-dropdown__icon,
.base-dropdown__chevron {
  flex-shrink: 0;
  font-size: 1.125rem;
}

.base-dropdown__chevron {
  transition: transform 120ms ease;
}

.base-dropdown__chevron--open {
  transform: rotate(180deg);
}

.base-dropdown__menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  left: 0;
  z-index: 60;
  max-height: 18rem;
  overflow-y: auto;
  border: 4px solid var(--color-primary);
  background: var(--color-background);
  padding: 0.25rem;
}

.base-dropdown__option {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  border: 2px solid transparent;
  background: var(--color-background);
  padding: 0.75rem 1rem;
  color: var(--color-primary);
  font-family: var(--font-headline);
  font-size: 0.875rem;
  font-weight: 700;
  text-align: left;
}

.base-dropdown__option:hover:not(:disabled),
.base-dropdown__option:focus-visible,
.base-dropdown__option--selected {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
  outline: none;
}

.base-dropdown__option:disabled {
  color: var(--color-outline);
}

.base-dropdown__option-label,
.base-dropdown__option-description {
  display: block;
}

.base-dropdown__option-label {
  white-space: nowrap;
}

.base-dropdown__option-description {
  margin-top: 0.25rem;
  color: inherit;
  font-family: var(--font-body);
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.5;
  opacity: 0.75;
}

.base-dropdown__empty {
  padding: 1rem;
  color: var(--color-on-surface-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  text-align: center;
}

.base-dropdown--compact {
  width: auto;
  min-width: 8.75rem;
}

.base-dropdown--compact .base-dropdown__trigger {
  min-height: 2.5rem;
  padding: 0.375rem 0.75rem;
  border-color: var(--color-outline-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
}

.base-dropdown--compact .base-dropdown__menu {
  min-width: 11rem;
}

.base-dropdown--disabled {
  cursor: not-allowed;
}
</style>
