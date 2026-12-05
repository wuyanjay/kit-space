import type { JSONContent } from '@tiptap/core'
import type { Editor } from '@tiptap/vue-3'

import type {
  PostEditorSnapshot,
  PostPreviewAssets,
} from '@/stores/PostStore'

export type EditorSaveStatus = 'saved' | 'unsaved' | 'saving'
export type EditorDialogMode = 'link' | 'image' | 'math-inline' | 'math-block'

export interface EditorCategoryOption {
  id: string
  label: string
  level: number
}

export interface PendingEditorImage {
  id: string
  file: File
}

export interface PostEditorSubmission {
  snapshot: PostEditorSnapshot
  coverFile: File | null
  inlineImages: PendingEditorImage[]
}

export interface PostEditorProps {
  modelValue: PostEditorSnapshot
  savedValue?: PostEditorSnapshot
  initialAssets?: PostPreviewAssets | null
  categories: EditorCategoryOption[]
  categoriesLoading?: boolean
  categoriesError?: string | null
  saving?: boolean
  uploading?: boolean
  uploadProgress?: number | null
}

export interface PostEditorEmits {
  'update:modelValue': [value: PostEditorSnapshot]
  'dirty-change': [isDirty: boolean]
  'retry-categories': []
  'toggle-navigation': []
  back: []
  preview: [submission: PostEditorSubmission]
  save: [submission: PostEditorSubmission]
  publish: [submission: PostEditorSubmission]
}

export interface PostEditorExposed {
  editor: Editor | null
  getSubmission: () => PostEditorSubmission
  markSaved: (snapshot?: PostEditorSnapshot) => void
  replaceInlineImage: (imageId: string, imageUrl: string) => void
}

export interface EditorOutlineItem {
  id: string
  text: string
  level: number
}

export interface DialogConfirmPayload {
  mode: EditorDialogMode
  text?: string
  url?: string
  openInNewTab?: boolean
  removeLink?: boolean
  alt?: string
  caption?: string
  file?: File
  latex?: string
}

export interface SerializedEditorContent {
  html: string
  json: JSONContent | null
}

export interface MathEditRequest {
  mode: 'math-inline' | 'math-block'
  latex: string
  position: number
}

export interface EditorHeaderProps {
  title: string
  status: EditorSaveStatus
  visibility: 'private' | 'public'
  busy?: boolean
}

export interface EditorHeaderEmits {
  'toggle-navigation': []
  back: []
  preview: []
  submit: []
}

export interface EditorToolbarProps {
  editor: Editor | null
  outlineOpen: boolean
}

export interface EditorToolbarEmits {
  'open-dialog': [mode: EditorDialogMode]
  'toggle-outline': []
}

export interface EditorCanvasProps {
  editor: Editor | null
  title: string
}

export interface EditorCanvasEmits {
  'update:title': [value: string]
}

export interface EditorOutlineProps {
  items: EditorOutlineItem[]
  activeId: string
  open: boolean
}

export interface EditorOutlineEmits {
  jump: [headingId: string]
  close: []
}

export interface EditorSettingsProps {
  snapshot: PostEditorSnapshot
  categories: EditorCategoryOption[]
  categoriesLoading?: boolean
  categoriesError?: string | null
  wordCount: number
  saving?: boolean
  uploading?: boolean
  uploadProgress?: number | null
  saveStatus: EditorSaveStatus
}

export interface EditorSettingsEmits {
  change: [patch: Partial<PostEditorSnapshot>]
  'cover-file': [file: File | null, previewUrl: string]
  'retry-categories': []
  reset: []
  submit: []
}

export interface EditorDialogsProps {
  mode: EditorDialogMode | null
  initialText?: string
  initialUrl?: string
  initialLatex?: string
  initialOpenInNewTab?: boolean
}

export interface EditorDialogsEmits {
  close: []
  confirm: [payload: DialogConfirmPayload]
}

export interface EditorTableControlsProps {
  editor: Editor | null
}
