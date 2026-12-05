<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'

import BaseConfirmDialog from '@/components/BaseConfirmDialog'
import PostEditor from '@/components/PostEditor'
import { showToast } from '@/directives/Toast'
import { usePostStore } from '@/stores/PostStore'

import type {
  EditorCategoryOption,
  PostEditorExposed,
  PostEditorSubmission,
} from '@/components/PostEditor'
import type {
  PostDetail,
  PostEditorSnapshot,
  UpdatePostRequest,
} from '@/stores/PostStore'
import type { PostPageEmits } from '../type'
import type { JSONContent } from '@tiptap/core'

const emit = defineEmits<PostPageEmits>()

const route = useRoute()
const router = useRouter()
const postStore = usePostStore()
const {
  categoriesError,
  categoriesLoading,
  categoryTree,
  isLoading,
  isSaving,
  isUploading,
  postError,
  uploadProgress,
} = storeToRefs(postStore)

const editorRef = ref<PostEditorExposed | null>(null)
const editorValue = ref<PostEditorSnapshot | null>(null)
const savedEditorValue = ref<PostEditorSnapshot | null>(null)
const isDirty = ref(false)
const allowNavigation = ref(false)
const postId = ref('')
const leaveConfirmOpen = ref(false)
let resolvePendingNavigation: ((confirmed: boolean) => void) | null = null

const categories = computed<EditorCategoryOption[]>(() => {
  const options: EditorCategoryOption[] = []

  function append(items: typeof categoryTree.value, level: number): void {
    items.forEach((item) => {
      options.push({ id: item._id, label: item.name, level })
      append(item.children ?? [], level + 1)
    })
  }

  append(categoryTree.value, 0)
  return options
})

function parseContentJson(value: string): JSONContent | null {
  if (!value.trim()) return null
  try {
    const parsed = JSON.parse(value) as unknown
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'type' in parsed &&
      parsed.type === 'doc'
    ) {
      return parsed as JSONContent
    }
    return null
  } catch {
    return null
  }
}

function mapPostToEditor(post: PostDetail): PostEditorSnapshot {
  const categoryId =
    typeof post.category === 'string'
      ? post.category
      : post.category?._id ?? ''

  return {
    title: post.title,
    summary: post.summary,
    visibility: post.visibility,
    categoryId,
    tags: [...post.tags],
    cover: post.cover,
    contentHtml: post.content_html,
    contentJson: parseContentJson(post.content_json),
  }
}

function getRoutePostId(): string {
  const value = route.params.postId
  return typeof value === 'string' ? value : ''
}

async function handleLoadCategories(): Promise<void> {
  try {
    await postStore.fetchCategoryTreeAction()
  } catch {
    // Store 统一提供分类错误信息。
  }
}

async function initializePost(): Promise<void> {
  try {
    const routePostId = getRoutePostId()
    if (routePostId) {
      const post = await postStore.fetchPostDetailAction(routePostId)
      postId.value = post._id
      savedEditorValue.value = mapPostToEditor(post)
      editorValue.value =
        postStore.getPreviewDraftAction(post._id) ?? savedEditorValue.value
      return
    }

    const post = await postStore.createPostAction({ visibility: 'private' })
    postId.value = post._id
    savedEditorValue.value = {
      ...mapPostToEditor(post),
      summary: '',
    }
    editorValue.value = savedEditorValue.value
    await router.replace({ name: 'post', params: { postId: post._id } })
  } catch {
    // Store 统一提供加载错误信息。
  }
}

function createUpdatePayload(snapshot: PostEditorSnapshot): UpdatePostRequest {
  return {
    title: snapshot.title.trim() || undefined,
    summary: snapshot.summary.trim(),
    visibility: snapshot.visibility,
    category: snapshot.categoryId || null,
    tags: snapshot.tags,
    cover: snapshot.cover,
    content_html: snapshot.contentHtml,
    content_json: snapshot.contentJson
      ? JSON.stringify(snapshot.contentJson)
      : '',
  }
}

async function uploadSubmissionImages(
  submission: PostEditorSubmission,
): Promise<PostEditorSnapshot> {
  for (const image of submission.inlineImages) {
    const url = await postStore.uploadPostImageAction(image.file)
    editorRef.value?.replaceInlineImage(image.id, url)
  }

  const nextSubmission = editorRef.value?.getSubmission() ?? submission
  const nextSnapshot = { ...nextSubmission.snapshot }

  if (submission.coverFile) {
    nextSnapshot.cover = await postStore.uploadPostImageAction(
      submission.coverFile,
    )
  }

  return nextSnapshot
}

async function savePost(
  submission: PostEditorSubmission,
  publish: boolean,
): Promise<void> {
  if (!postId.value || isSaving.value || isUploading.value) return
  try {
    const uploadedSnapshot = await uploadSubmissionImages(submission)
    const finalSnapshot: PostEditorSnapshot = {
      ...uploadedSnapshot,
      visibility: publish ? 'public' : 'private',
    }
    const post = await postStore.updatePostAction(
      postId.value,
      createUpdatePayload(finalSnapshot),
    )
    const savedSnapshot = mapPostToEditor(post)
    savedEditorValue.value = savedSnapshot
    editorValue.value = savedSnapshot
    editorRef.value?.markSaved(savedSnapshot)
    postStore.clearPreviewDraftAction(post._id)
    showToast({
      type: 'success',
      message: publish ? '博客已公开发布。' : '草稿已保存。',
    })

    if (publish) {
      allowNavigation.value = true
      await router.push({
        name: 'previewPost',
        params: { postId: post._id },
      })
    }
  } catch {
    // Store 统一提供保存或上传错误信息。
  }
}

function handlePreview(submission: PostEditorSubmission): void {
  if (!postId.value) return
  if (isDirty.value) {
    postStore.setPreviewDraftAction(postId.value, submission.snapshot, {
      coverFile: submission.coverFile,
      inlineImages: submission.inlineImages,
    })
  } else {
    postStore.clearPreviewDraftAction(postId.value)
  }
  allowNavigation.value = true
  void router.push({
    name: 'previewPost',
    params: { postId: postId.value },
    query: { source: 'editor' },
  })
}

function handleBack(): void {
  void router.push({ name: 'works' })
}

function handleRetry(): void {
  void initializePost()
}

function handleCancelLeave(): void {
  leaveConfirmOpen.value = false
  resolvePendingNavigation?.(false)
  resolvePendingNavigation = null
}

function handleConfirmLeave(): void {
  allowNavigation.value = true
  leaveConfirmOpen.value = false
  resolvePendingNavigation?.(true)
  resolvePendingNavigation = null
}

onBeforeRouteLeave(() => {
  if (allowNavigation.value || !isDirty.value) return true
  leaveConfirmOpen.value = true
  return new Promise<boolean>((resolve) => {
    resolvePendingNavigation = resolve
  })
})

watch(postError, (message) => {
  if (message && editorValue.value) {
    showToast({ type: 'error', message })
  }
})

onMounted(() => {
  void Promise.all([initializePost(), handleLoadCategories()])
})
</script>

<template>
  <section v-if="isLoading && !editorValue" class="flex min-h-screen items-center justify-center p-6">
    <div class="w-full max-w-xl border-4 border-primary p-8 text-center">
      <h1 class="font-headline text-4xl font-extrabold text-primary">正在打开写作空间</h1>
      <p class="mt-3 text-on-surface-variant">正在创建或读取草稿，请稍候。</p>
    </div>
  </section>

  <section v-else-if="!editorValue" class="flex min-h-screen items-center justify-center p-6">
    <div class="w-full max-w-xl border-4 border-error p-8">
      <h1 class="font-headline text-4xl font-extrabold text-primary">编辑器暂时不可用</h1>
      <p class="mt-3 text-on-surface-variant">{{ postError || '博客读取失败，请稍后重试。' }}</p>
      <div class="mt-6 grid grid-cols-2 gap-3">
        <button class="border-2 border-primary px-4 py-3 font-headline font-bold text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary" type="button" @click="handleBack">返回作品</button>
        <button class="border-2 border-primary bg-primary px-4 py-3 font-headline font-bold text-on-primary hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-primary" type="button" @click="handleRetry">重新加载</button>
      </div>
    </div>
  </section>

  <template v-else>
    <PostEditor
      ref="editorRef"
      v-model="editorValue"
      :categories="categories"
      :categories-error="categoriesError"
      :categories-loading="categoriesLoading"
      :initial-assets="postStore.getPreviewAssetsAction(postId)"
      :saved-value="savedEditorValue ?? undefined"
      :saving="isSaving"
      :upload-progress="uploadProgress"
      :uploading="isUploading"
      @back="handleBack"
      @dirty-change="isDirty = $event"
      @preview="handlePreview"
      @publish="savePost($event, true)"
      @retry-categories="handleLoadCategories"
      @save="savePost($event, false)"
      @toggle-navigation="emit('toggle-navigation')"
    />

    <BaseConfirmDialog
      v-if="leaveConfirmOpen"
      title="离开编辑器"
      message="当前博客还有未保存修改。离开后，这些修改将不会保留。"
      confirm-label="放弃修改"
      cancel-label="继续编辑"
      destructive
      @cancel="handleCancelLeave"
      @confirm="handleConfirmLeave"
    />

  </template>
</template>

<style scoped>
</style>
