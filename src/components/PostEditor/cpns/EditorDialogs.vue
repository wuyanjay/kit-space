<script setup lang="ts">
import katex from 'katex'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import type {
  DialogConfirmPayload,
  EditorDialogMode,
  EditorDialogsEmits,
  EditorDialogsProps,
} from '../type'

const props = withDefaults(defineProps<EditorDialogsProps>(), {
  mode: null,
  initialText: '',
  initialUrl: '',
  initialLatex: '',
  initialOpenInNewTab: true,
})

const emit = defineEmits<EditorDialogsEmits>()

const text = ref('')
const url = ref('')
const alt = ref('')
const caption = ref('')
const latex = ref('')
const openInNewTab = ref(true)
const selectedFile = ref<File | null>(null)
const localImagePreview = ref('')
const errorMessage = ref('')

const imagePreviewSource = computed(() => localImagePreview.value || url.value.trim())
const isMathDialog = computed(
  () => props.mode === 'math-inline' || props.mode === 'math-block',
)
const mathPreview = computed(() => {
  const source = latex.value.trim()

  if (!isMathDialog.value || !source) {
    return { html: '', error: '' }
  }

  try {
    return {
      html: katex.renderToString(source, {
        displayMode: props.mode === 'math-block',
        throwOnError: true,
        trust: false,
      }),
      error: '',
    }
  } catch (error: unknown) {
    return {
      html: '',
      error: error instanceof Error ? error.message : '公式格式无法解析。',
    }
  }
})

function getDialogTitle(mode: EditorDialogMode): string {
  if (mode === 'link') return '插入链接'
  if (mode === 'image') return '插入图片'
  return mode === 'math-inline' ? '插入行内公式' : '插入块级公式'
}

function normalizeLinkUrl(value: string): string {
  const trimmed = value.trim()
  if (
    !trimmed ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    /^(https?:|mailto:|tel:)/i.test(trimmed)
  ) {
    return trimmed
  }
  return `https://${trimmed}`
}

function handleFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  input.value = ''
  errorMessage.value = ''

  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    errorMessage.value = '仅支持 JPG、PNG、GIF 或 WEBP 图片。'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    errorMessage.value = '图片不能超过 5 MB。'
    return
  }

  selectedFile.value = file
  url.value = ''
  if (localImagePreview.value) URL.revokeObjectURL(localImagePreview.value)
  localImagePreview.value = URL.createObjectURL(file)
}

function handleImageUrlInput(): void {
  selectedFile.value = null
  if (localImagePreview.value) URL.revokeObjectURL(localImagePreview.value)
  localImagePreview.value = ''
}

function handleConfirm(): void {
  const mode = props.mode
  if (!mode) return
  errorMessage.value = ''

  let payload: DialogConfirmPayload

  if (mode === 'link') {
    const nextUrl = normalizeLinkUrl(url.value)
    if (!nextUrl) {
      errorMessage.value = '请输入链接地址。'
      return
    }
    try {
      if (!nextUrl.startsWith('/') && !nextUrl.startsWith('#')) {
        new URL(nextUrl)
      }
    } catch {
      errorMessage.value = '链接地址格式不正确。'
      return
    }
    payload = {
      mode,
      text: text.value.trim(),
      url: nextUrl,
      openInNewTab: openInNewTab.value,
    }
  } else if (mode === 'image') {
    const nextUrl = url.value.trim()
    if (!selectedFile.value && !nextUrl) {
      errorMessage.value = '请选择本地图片或输入图片地址。'
      return
    }
    payload = {
      mode,
      url: nextUrl,
      alt: alt.value.trim(),
      caption: caption.value.trim(),
      file: selectedFile.value ?? undefined,
    }
  } else {
    const nextLatex = latex.value.trim()
    if (!nextLatex) {
      errorMessage.value = '请输入 LaTeX 公式。'
      return
    }
    payload = { mode, latex: nextLatex }
  }

  emit('confirm', payload)
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.mode) {
    emit('close')
  }
}

watch(
  () => props.mode,
  (mode) => {
    if (!mode) return
    text.value = props.initialText
    url.value = props.initialUrl
    alt.value = ''
    caption.value = ''
    latex.value = props.initialLatex
    openInNewTab.value = props.initialOpenInNewTab
    selectedFile.value = null
    if (localImagePreview.value) URL.revokeObjectURL(localImagePreview.value)
    localImagePreview.value = ''
    errorMessage.value = ''
  },
)

function handleRemoveLink(): void {
  emit('confirm', { mode: 'link', removeLink: true })
}

window.addEventListener('keydown', handleKeydown)
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (localImagePreview.value) URL.revokeObjectURL(localImagePreview.value)
})
</script>

<template>
  <div
    v-if="mode"
    class="fixed inset-0 z-50 flex items-center justify-center bg-background p-4"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="`editor-dialog-${mode}`"
    @mousedown.self="emit('close')"
  >
    <form class="editor-dialog w-full max-w-xl border-4 border-primary bg-surface-container-lowest" @submit.prevent="handleConfirm">
      <header class="shrink-0 flex items-center justify-between border-b-2 border-primary px-5 py-4">
        <div>
          <h2 :id="`editor-dialog-${mode}`" class="font-headline text-2xl font-extrabold text-primary">
            {{ getDialogTitle(mode) }}
          </h2>
        </div>
        <button class="border-2 border-primary p-1 text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary" type="button" aria-label="关闭对话框" @click="emit('close')">
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </header>

      <div class="editor-dialog__body space-y-5 p-5 sm:p-6">
        <template v-if="mode === 'link'">
          <label class="field-label" for="link-text">链接文字</label>
          <input id="link-text" v-model="text" class="field-control" placeholder="未选择文字时必填" />
          <label class="field-label" for="link-url">链接地址</label>
          <input id="link-url" v-model="url" class="field-control" type="text" inputmode="url" placeholder="https://example.com" />
          <label class="flex items-center gap-3 font-headline text-sm font-bold text-primary">
            <input v-model="openInNewTab" class="h-5 w-5 accent-white" type="checkbox" />
            在新标签页打开
          </label>
        </template>

        <template v-else-if="mode === 'image'">
          <div>
            <span class="field-label mb-2">本地图片</span>
            <label
              class="inline-flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-primary bg-background px-4 py-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-within:outline-4 focus-within:outline-offset-2 focus-within:outline-primary"
              for="image-file"
            >
              <span class="material-symbols-outlined text-lg" aria-hidden="true">upload</span>
              <span>{{ selectedFile ? `更换图片（${selectedFile.name}）` : '选择本地图片' }}</span>
              <input
                id="image-file"
                class="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                @change="handleFileChange"
              />
            </label>
          </div>
          <div class="flex items-center gap-3" aria-hidden="true">
            <span class="h-px flex-1 bg-outline-variant"></span>
            <span class="font-mono text-xs text-on-surface-variant">或</span>
            <span class="h-px flex-1 bg-outline-variant"></span>
          </div>
          <label class="field-label" for="image-url">图片地址</label>
          <input id="image-url" v-model="url" class="field-control" type="text" inputmode="url" placeholder="https://example.com/image.webp 或 /uploads/..." @input="handleImageUrlInput" />
          <label class="field-label" for="image-alt">替代文字</label>
          <input id="image-alt" v-model="alt" class="field-control" placeholder="简要描述图片内容" />
          <label class="field-label" for="image-caption">图片注释</label>
          <input id="image-caption" v-model="caption" class="field-control" placeholder="展示在图片下方的说明文字（可选）" />
          <div v-if="imagePreviewSource" class="image-preview-card">
            <img :src="imagePreviewSource" alt="待插入图片预览" />
          </div>
        </template>

        <template v-else>
          <label class="field-label" for="math-latex">LaTeX 公式</label>
          <textarea id="math-latex" v-model="latex" class="field-control min-h-32 resize-y font-mono" placeholder="例如：E = mc^2" />
          <section class="math-preview-card" aria-live="polite" aria-label="公式预览">
            <p class="field-label border-b-2 border-outline-variant px-4 py-3">公式预览</p>
            <div class="math-preview-card__content">
              <div v-if="mathPreview.html" class="max-w-full overflow-x-auto" v-html="mathPreview.html"></div>
              <p v-else-if="mathPreview.error" class="text-sm leading-6 text-error">{{ mathPreview.error }}</p>
              <p v-else class="text-sm text-on-surface-variant">输入 LaTeX 后将在这里实时显示公式。</p>
            </div>
          </section>
          <p class="text-sm leading-6 text-on-surface-variant">选择已有公式后再次点击对应公式按钮，可直接编辑公式内容。</p>
        </template>

        <p v-if="errorMessage" class="border-2 border-error p-3 text-sm text-error" role="alert">{{ errorMessage }}</p>
      </div>

      <footer
        class="grid shrink-0 border-t-2 border-primary"
        :class="mode === 'link' && initialUrl ? 'grid-cols-3' : 'grid-cols-2'"
      >
        <button class="dialog-action border-r-2 border-primary" type="button" @click="emit('close')">取消</button>
        <button
          v-if="mode === 'link' && initialUrl"
          class="dialog-action border-r-2 border-primary"
          type="button"
          @click="handleRemoveLink"
        >
          移除链接
        </button>
        <button class="dialog-action dialog-action--primary" type="submit">确认插入</button>
      </footer>
    </form>
  </div>
</template>

<style scoped>
.editor-dialog {
  display: flex;
  max-height: calc(100vh - 2rem);
  flex-direction: column;
}

.editor-dialog__body {
  overflow-y: auto;
}

.field-label {
  display: block;
  color: var(--color-on-surface-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.field-control {
  width: 100%;
  border: 2px solid var(--color-outline-variant);
  background: var(--color-background);
  padding: 0.75rem;
  color: var(--color-primary);
  outline: none;
}

.field-control:hover,
.field-control:focus { border-color: var(--color-primary); }
.field-control:focus { outline: 4px solid var(--color-primary); outline-offset: 2px; }

.image-preview-card {
  border: 2px solid var(--color-primary);
  padding: 0.5rem;
}

.math-preview-card {
  border: 2px solid var(--color-primary);
}

.math-preview-card__content {
  display: flex;
  min-height: 6rem;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 1rem;
  text-align: center;
}

.image-preview-card img {
  display: block;
  width: 100%;
  max-height: 16rem;
  border: 2px solid var(--color-primary);
  object-fit: contain;
}

.dialog-action {
  padding: 1rem;
  color: var(--color-primary);
  font-family: var(--font-headline);
  font-weight: 800;
}

.dialog-action:hover,
.dialog-action:focus-visible,
.dialog-action--primary {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.dialog-action--primary:hover,
.dialog-action--primary:focus-visible {
  background: var(--color-background);
  color: var(--color-primary);
}

.dialog-action:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: -4px;
}
</style>
