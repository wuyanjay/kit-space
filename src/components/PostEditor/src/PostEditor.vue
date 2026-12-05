<script setup lang="ts">
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { TableKit } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import Underline from '@tiptap/extension-underline'
import StarterKit from '@tiptap/starter-kit'
import { useEditor } from '@tiptap/vue-3'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import 'katex/dist/katex.min.css'

import { showToast } from '@/directives/Toast'

import EditorCanvas from '../cpns/EditorCanvas.vue'
import EditorDialogs from '../cpns/EditorDialogs.vue'
import EditorHeader from '../cpns/EditorHeader.vue'
import EditorOutline from '../cpns/EditorOutline.vue'
import EditorSettings from '../cpns/EditorSettings.vue'
import EditorTableControls from '../cpns/EditorTableControls.vue'
import EditorToolbar from '../cpns/EditorToolbar.vue'
import { BracketCompletion } from '../extensions/BracketCompletion'
import { CodeBlockKeyboard } from '../extensions/CodeBlockKeyboard'
import { CodeBracketHighlighting } from '../extensions/CodeBracketHighlighting'
import { FormatPainter } from '../extensions/FormatPainter'
import { HeadingWithId } from '../extensions/HeadingWithId'
import { HeadingFold } from '../extensions/HeadingFold'
import { MathBlock, MathInline } from '../extensions/MathNodes'
import { OrderedListContinuation } from '../extensions/OrderedListContinuation'
import { RichHighlight } from '../extensions/RichHighlight'
import { RichImage } from '../extensions/RichImage'
import { RichCodeBlock } from '../extensions/RichCodeBlock'
import { TabIndent } from '../extensions/TabIndent'
import { useEditorDialogs } from '../composables/useEditorDialogs'
import { useEditorOutline } from '../composables/useEditorOutline'
import {
  createPendingImageId,
  readImageAsDataUrl,
  validateEditorImage,
} from '../utils/image'
import {
  cloneEditorSnapshot,
  getSnapshotMetadataFingerprint,
} from '../utils/snapshot'

import type { PostEditorSnapshot } from '@/stores/PostStore'
import type {
  EditorSaveStatus,
  PostEditorEmits,
  PostEditorExposed,
  PostEditorProps,
  PostEditorSubmission,
  MathEditRequest,
} from '../type'

const props = withDefaults(defineProps<PostEditorProps>(), {
  categoriesLoading: false,
  categoriesError: null,
  saving: false,
  uploading: false,
  uploadProgress: null,
})

const emit = defineEmits<PostEditorEmits>()

const snapshot = ref<PostEditorSnapshot>(cloneEditorSnapshot(props.modelValue))
const lastSavedSnapshot = shallowRef<PostEditorSnapshot>(
  cloneEditorSnapshot(props.savedValue ?? props.modelValue),
)
const coverFile = shallowRef<File | null>(props.initialAssets?.coverFile ?? null)
const pendingImages = new Map<string, File>()
props.initialAssets?.inlineImages.forEach((image) => {
  pendingImages.set(image.id, image.file)
})
const pendingImageRevision = ref(0)
const contentDirty = ref(
  props.savedValue
    ? props.modelValue.contentHtml !== props.savedValue.contentHtml
    : false,
)
const wordCount = ref(0)
let editorSyncTimer: ReturnType<typeof setTimeout> | undefined
let wordCountTimer: ReturnType<typeof setTimeout> | undefined
const outlineHooks = {
  refresh: (): void => {},
  schedule: (): void => {},
  updateActive: (): void => {},
}
const mathEditHooks = {
  open: (_request: MathEditRequest): void => {},
}

function emitSnapshot(): void {
  emit('update:modelValue', snapshot.value)
}

function clearEditorSyncTimers(): void {
  clearTimeout(editorSyncTimer)
  clearTimeout(wordCountTimer)
  editorSyncTimer = undefined
  wordCountTimer = undefined
}

function scheduleEditorSync(): void {
  clearTimeout(editorSyncTimer)
  editorSyncTimer = setTimeout(() => {
    editorSyncTimer = undefined
    syncSnapshotFromEditor()
  }, 600)
}

function updateWordCount(): void {
  wordCount.value = editor.value?.getText().trim().length ?? 0
}

function scheduleWordCountUpdate(): void {
  clearTimeout(wordCountTimer)
  wordCountTimer = setTimeout(() => {
    wordCountTimer = undefined
    updateWordCount()
  }, 300)
}

function syncSnapshotFromEditor(): PostEditorSnapshot {
  clearTimeout(editorSyncTimer)
  editorSyncTimer = undefined
  const currentEditor = editor.value
  if (!currentEditor || currentEditor.isEmpty) {
    snapshot.value = {
      ...snapshot.value,
      contentHtml: '',
      contentJson: null,
    }
  } else {
    snapshot.value = {
      ...snapshot.value,
      contentHtml: currentEditor.getHTML(),
      contentJson: currentEditor.getJSON(),
    }
  }
  emitSnapshot()
  return snapshot.value
}

const editor = useEditor({
  extensions: [
    StarterKit.configure({
      codeBlock: false,
      heading: false,
      link: false,
      underline: false,
    }),
    HeadingWithId.configure({ levels: [1, 2, 3] }),
    HeadingFold,
    Underline,
    RichHighlight.configure({ multicolor: true }),
    Link.configure({
      openOnClick: true,
      autolink: true,
      defaultProtocol: 'https',
      HTMLAttributes: { rel: 'noopener noreferrer' },
    }),
    RichImage.configure({ allowBase64: true }),
    Placeholder.configure({
      placeholder: '开始写作。用标题组织结构，用工具栏添加图片、代码、公式和表格。',
      emptyEditorClass: 'is-editor-empty',
    }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    RichCodeBlock.configure({
      defaultLanguage: 'plaintext',
    }),
    CodeBlockKeyboard,
    CodeBracketHighlighting,
    BracketCompletion,
    OrderedListContinuation,
    TableKit.configure({
      table: { resizable: true, cellMinWidth: 80 },
    }),
    FormatPainter,
    TabIndent,
    MathInline.configure({
      onEdit: (request) => mathEditHooks.open(request),
    }),
    MathBlock.configure({
      onEdit: (request) => mathEditHooks.open(request),
    }),
  ],
  content: props.modelValue.contentJson ?? props.modelValue.contentHtml,
  editorProps: {
    attributes: {
      class: 'wuyan-rich-content',
    },
    handlePaste: (_view, event) => {
      const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
        file.type.startsWith('image/'),
      )
      if (!files.length) return false
      event.preventDefault()
      files.forEach((file) => void insertLocalImage(file))
      return true
    },
    handleDrop: (_view, event) => {
      const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
        file.type.startsWith('image/'),
      )
      if (!files.length) return false
      event.preventDefault()
      files.forEach((file) => void insertLocalImage(file))
      return true
    },
  },
  onCreate: () => {
    updateWordCount()
    void nextTick(outlineHooks.refresh)
  },
  onUpdate: () => {
    contentDirty.value = true
    scheduleEditorSync()
    scheduleWordCountUpdate()
    if (outlineOpen.value) outlineHooks.schedule()
  },
  onSelectionUpdate: () => {
    outlineHooks.updateActive()
  },
})

const {
  outlineOpen,
  outlineItems,
  activeOutlineId,
  refreshOutline,
  scheduleOutlineRefresh,
  updateActiveOutline,
  jumpToHeading,
} = useEditorOutline(editor)

outlineHooks.refresh = refreshOutline
outlineHooks.schedule = scheduleOutlineRefresh
outlineHooks.updateActive = updateActiveOutline

const {
  dialogMode,
  dialogInitialText,
  dialogInitialUrl,
  dialogInitialLatex,
  dialogInitialOpenInNewTab,
  openDialog,
  openMathDialog,
  confirmDialog,
} = useEditorDialogs(editor, insertLocalImage)

mathEditHooks.open = openMathDialog

const isDirty = computed(() => {
  pendingImageRevision.value
  return (
    contentDirty.value ||
    getSnapshotMetadataFingerprint(snapshot.value) !==
      getSnapshotMetadataFingerprint(lastSavedSnapshot.value) ||
    Boolean(coverFile.value) ||
    pendingImages.size > 0
  )
})
const saveStatus = computed<EditorSaveStatus>(() => {
  if (props.saving || props.uploading) return 'saving'
  return isDirty.value ? 'unsaved' : 'saved'
})
const busy = computed(() => props.saving || props.uploading)

function handleSnapshotChange(patch: Partial<PostEditorSnapshot>): void {
  snapshot.value = {
    ...snapshot.value,
    ...patch,
    tags: patch.tags ? [...patch.tags] : snapshot.value.tags,
  }
  emitSnapshot()
}

function handleCoverFile(file: File | null, previewUrl: string): void {
  coverFile.value = file
  snapshot.value = { ...snapshot.value, cover: previewUrl }
  emitSnapshot()
}

async function insertLocalImage(
  file: File,
  alt = '',
  caption = '',
): Promise<void> {
  const validationError = validateEditorImage(file)
  if (validationError) {
    showToast({ type: 'error', message: validationError })
    return
  }

  try {
    const source = await readImageAsDataUrl(file)
    const pendingId = createPendingImageId()
    pendingImages.set(pendingId, file)
    pendingImageRevision.value += 1
    editor.value
      ?.chain()
      .focus()
      .setImage({ src: source, alt, caption, pendingId } as never)
      .run()
  } catch {
    showToast({ type: 'error', message: '图片读取失败，请重新选择。' })
  }
}

function getSubmission(): PostEditorSubmission {
  const nextSnapshot = syncSnapshotFromEditor()

  const activePendingIds = new Set<string>()
  editor.value?.state.doc.descendants((node) => {
    if (node.type.name === 'image' && node.attrs.pendingId) {
      activePendingIds.add(String(node.attrs.pendingId))
    }
    return true
  })
  pendingImages.forEach((_file, imageId) => {
    if (!activePendingIds.has(imageId)) {
      pendingImages.delete(imageId)
      pendingImageRevision.value += 1
    }
  })

  return {
    snapshot: cloneEditorSnapshot(nextSnapshot),
    coverFile: coverFile.value,
    inlineImages: Array.from(pendingImages, ([id, file]) => ({ id, file })),
  }
}

function handlePreview(): void {
  emit('preview', getSubmission())
}

function handleSubmit(): void {
  const submission = getSubmission()
  if (submission.snapshot.visibility === 'public') {
    emit('publish', submission)
  } else {
    emit('save', submission)
  }
}

function handleReset(): void {
  clearEditorSyncTimers()
  const resetValue = cloneEditorSnapshot(lastSavedSnapshot.value)
  snapshot.value = resetValue
  contentDirty.value = false
  coverFile.value = null
  pendingImages.clear()
  pendingImageRevision.value += 1
  editor.value?.commands.setContent(
    resetValue.contentJson ?? resetValue.contentHtml,
    { emitUpdate: false },
  )
  emitSnapshot()
  updateWordCount()
  void nextTick(refreshOutline)
}

function replaceInlineImage(imageId: string, imageUrl: string): void {
  const currentEditor = editor.value
  if (!currentEditor) return

  const transaction = currentEditor.state.tr
  let changed = false
  currentEditor.state.doc.descendants((node, position) => {
    if (node.type.name === 'image' && node.attrs.pendingId === imageId) {
      transaction.setNodeMarkup(position, undefined, {
        ...node.attrs,
        src: imageUrl,
        pendingId: null,
      })
      changed = true
      return false
    }
    return true
  })

  if (changed) {
    currentEditor.view.dispatch(transaction)
  }
  pendingImages.delete(imageId)
  pendingImageRevision.value += 1
  syncSnapshotFromEditor()
}

function markSaved(value?: PostEditorSnapshot): void {
  clearEditorSyncTimers()
  const nextValue = value ? cloneEditorSnapshot(value) : syncSnapshotFromEditor()
  snapshot.value = nextValue
  editor.value?.commands.setContent(
    nextValue.contentJson ?? nextValue.contentHtml,
    { emitUpdate: false },
  )
  lastSavedSnapshot.value = cloneEditorSnapshot(nextValue)
  contentDirty.value = false
  coverFile.value = null
  pendingImages.clear()
  pendingImageRevision.value += 1
  emitSnapshot()
  updateWordCount()
  void nextTick(refreshOutline)
}

function handleToggleOutline(): void {
  outlineOpen.value = !outlineOpen.value
  if (outlineOpen.value) void nextTick(refreshOutline)
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  if (!isDirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

watch(isDirty, (value) => emit('dirty-change', value), { immediate: true })

onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload)
})

onBeforeUnmount(() => {
  clearEditorSyncTimers()
  window.removeEventListener('beforeunload', handleBeforeUnload)
  editor.value?.destroy()
})

defineExpose<PostEditorExposed>({
  get editor() {
    return editor.value ?? null
  },
  getSubmission,
  markSaved,
  replaceInlineImage,
})
</script>

<template>
  <div class="editor-mode min-w-0 bg-background">
    <EditorHeader
      :busy="busy"
      :status="saveStatus"
      :title="snapshot.title"
      :visibility="snapshot.visibility"
      @back="emit('back')"
      @preview="handlePreview"
      @submit="handleSubmit"
      @toggle-navigation="emit('toggle-navigation')"
    />

    <EditorToolbar
      :editor="editor ?? null"
      :outline-open="outlineOpen"
      @open-dialog="openDialog"
      @toggle-outline="handleToggleOutline"
    />

    <main
      class="editor-layout gap-4 p-4 sm:gap-6 sm:p-8"
      :class="{ 'editor-layout--outline-open': outlineOpen }"
    >
      <div class="min-w-0">
        <EditorCanvas
          :editor="editor ?? null"
          :title="snapshot.title"
          @update:title="handleSnapshotChange({ title: $event })"
        />
        <EditorTableControls :editor="editor ?? null" />
      </div>

      <EditorOutline
        :active-id="activeOutlineId"
        :items="outlineItems"
        :open="outlineOpen"
        @close="outlineOpen = false"
        @jump="jumpToHeading"
      />

      <EditorSettings
        :categories="categories"
        :categories-error="categoriesError"
        :categories-loading="categoriesLoading"
        :save-status="saveStatus"
        :saving="saving"
        :snapshot="snapshot"
        :upload-progress="uploadProgress"
        :uploading="uploading"
        :word-count="wordCount"
        @change="handleSnapshotChange"
        @cover-file="handleCoverFile"
        @reset="handleReset"
        @retry-categories="emit('retry-categories')"
        @submit="handleSubmit"
      />
    </main>

    <EditorDialogs
      :initial-latex="dialogInitialLatex"
      :initial-open-in-new-tab="dialogInitialOpenInNewTab"
      :initial-text="dialogInitialText"
      :initial-url="dialogInitialUrl"
      :mode="dialogMode"
      @close="dialogMode = null"
      @confirm="confirmDialog"
    />
  </div>
</template>

<style scoped>
.editor-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  align-items: start;
}

.editor-layout--outline-open {
  grid-template-columns: minmax(0, 1fr) 240px 320px;
}

@media (max-width: 1279px) {
  .editor-layout,
  .editor-layout--outline-open {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
