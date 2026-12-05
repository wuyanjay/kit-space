<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import BaseConfirmDialog from '@/components/BaseConfirmDialog'
import PostRenderer from '@/components/PostRenderer'
import { showToast } from '@/directives/Toast'
import { useAccountStore } from '@/stores/AccountStore'
import { usePostStore } from '@/stores/PostStore'

import PostComments from '../cpns/PostComments.vue'

import type {
  PostRendererExposed,
  RenderedHeading,
} from '@/components/PostRenderer'
import type {
  PostComment,
  PostDetail,
  PostEditorSnapshot,
} from '@/stores/PostStore'
import type { PreviewPostPageEmits, ReplyCommentPayload } from '../type'
import type { JSONContent } from '@tiptap/core'

const emit = defineEmits<PreviewPostPageEmits>()

const route = useRoute()
const router = useRouter()
const accountStore = useAccountStore()
const postStore = usePostStore()
const { profile } = storeToRefs(accountStore)
const {
  commentDeletingId,
  comments,
  commentsLoading,
  commentSubmitting,
  followingAuthorId,
  isLoading,
  likingPost,
  postError,
} = storeToRefs(postStore)

const rendererRef = ref<PostRendererExposed | null>(null)
const outlineNavRef = ref<HTMLElement | null>(null)
const post = ref<PostDetail | null>(null)
const snapshot = ref<PostEditorSnapshot | null>(null)
const headings = ref<RenderedHeading[]>([])
const activeHeadingId = ref('')
const readingProgress = ref(0)
const commentsLoadError = ref('')
const commentResetKey = ref(0)
const pendingDeleteComment = ref<PostComment | null>(null)

const postId = computed(() => {
  const value = route.params.postId
  return typeof value === 'string' ? value : postStore.currentPost?._id ?? ''
})
const isUnsavedPreview = computed(() =>
  Boolean(postStore.getPreviewDraftAction(postId.value)),
)
const isLiked = computed(() => Boolean(post.value?.isLiked))
const likeCount = computed(() => post.value?.likeCount ?? 0)
const commentCount = computed(() => post.value?.commentCount ?? 0)
const currentUserId = computed(() => profile.value.userId)
const postAuthorId = computed(() => post.value?.author?._id ?? '')
const isCurrentUserPostAuthor = computed(
  () =>
    (Boolean(currentUserId.value) &&
      currentUserId.value === postAuthorId.value) ||
    (Boolean(profile.value.username) &&
      profile.value.username === post.value?.author?.username),
)
const isFollowingAuthor = computed(() => Boolean(post.value?.isFollowing))
const canFollowAuthor = computed(
  () => Boolean(postAuthorId.value) && !isCurrentUserPostAuthor.value,
)
const followAuthorLabel = computed(() => {
  if (followingAuthorId.value === postAuthorId.value) {
    return '处理中…'
  }

  return isFollowingAuthor.value ? '已关注' : '关注'
})
const categoryName = computed(() => {
  const selectedCategoryId = snapshot.value?.categoryId
  const pendingCategories = [...postStore.categoryTree]
  while (pendingCategories.length) {
    const category = pendingCategories.shift()
    if (!category) break
    if (category._id === selectedCategoryId) return category.name
    pendingCategories.push(...(category.children ?? []))
  }

  const category = post.value?.category
  return typeof category === 'object' && category ? category.name : '未分类'
})
const authorNickname = computed(
  () =>
    (isCurrentUserPostAuthor.value ? profile.value.nickname : '') ||
    post.value?.author?.nickname ||
    '未设置昵称',
)
const authorUsername = computed(
  () => post.value?.author?.username || profile.value.username || 'unknown',
)
const authorAvatar = computed(() => {
  const candidate =
    (isCurrentUserPostAuthor.value ? profile.value.avatarUrl : '') ||
    post.value?.author?.avatar ||
    ''
  return candidate.replace(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/uploads\//i,
    '/uploads/',
  )
})
const authorSpaceLocation = computed(() =>
  isCurrentUserPostAuthor.value
    ? { name: 'works' }
    : { name: 'works', params: { userId: postAuthorId.value } },
)
const publishedLabel = computed(() => {
  const source = post.value?.publishedAt || post.value?.updatedAt
  if (!source) return '尚未保存'
  const date = new Date(source)
  return Number.isNaN(date.getTime())
    ? source
    : new Intl.DateTimeFormat('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date)
})

const backContext = computed<{
  label: string
  to:
    | { name: 'home' }
    | { name: 'ranking' }
    | { name: 'messages' }
    | { name: 'post'; params: { postId: string } }
    | { name: 'works'; params?: { userId: string } }
}>(() => {
  const fromQuery =
    typeof route.query.from === 'string'
      ? route.query.from
      : typeof route.query.source === 'string'
        ? route.query.source
        : ''
  const authorIdQuery =
    typeof route.query.authorId === 'string' ? route.query.authorId.trim() : ''

  const historyBack =
    typeof router.options.history.state.back === 'string'
      ? router.options.history.state.back
      : ''

  const sourceKey =
    fromQuery ||
    (historyBack.startsWith('/home')
      ? 'home'
      : historyBack.startsWith('/ranking')
        ? 'ranking'
        : historyBack.startsWith('/messages')
          ? 'messages'
          : historyBack.startsWith('/post')
            ? 'editor'
            : historyBack.startsWith('/works/')
              ? 'author'
              : historyBack.startsWith('/works')
                ? 'works'
                : '')

  if (sourceKey === 'home') {
    return { label: '返回首页', to: { name: 'home' } }
  }

  if (sourceKey === 'ranking') {
    return { label: '返回排行', to: { name: 'ranking' } }
  }

  if (sourceKey === 'messages') {
    return { label: '返回消息', to: { name: 'messages' } }
  }

  if (sourceKey === 'editor' && postId.value) {
    return {
      label: '返回编辑',
      to: { name: 'post', params: { postId: postId.value } },
    }
  }

  if (sourceKey === 'author') {
    const targetAuthorId =
      authorIdQuery ||
      historyBack.replace(/^\/works\//, '').split(/[?#]/)[0] ||
      postAuthorId.value
    if (targetAuthorId) {
      return {
        label: '返回作者空间',
        to: { name: 'works', params: { userId: targetAuthorId } },
      }
    }
  }

  return { label: '返回作品', to: { name: 'works' } }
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

function mapPostToSnapshot(value: PostDetail): PostEditorSnapshot {
  const categoryId =
    typeof value.category === 'string'
      ? value.category
      : value.category?._id ?? ''
  return {
    title: value.title,
    summary: value.summary,
    visibility: value.visibility,
    categoryId,
    tags: [...value.tags],
    cover: value.cover,
    contentHtml: value.content_html,
    contentJson: parseContentJson(value.content_json),
  }
}

async function loadPreview(): Promise<void> {
  if (!postId.value) return
  const draft = postStore.getPreviewDraftAction(postId.value)

  if (draft) {
    snapshot.value = draft
  }

  if (postStore.currentPost?._id === postId.value) {
    post.value = postStore.currentPost
    snapshot.value = draft ?? mapPostToSnapshot(postStore.currentPost)
    document.title = `${snapshot.value.title || '未命名博客'} | 预览`
    if (draft) {
      return
    }
  }

  try {
    const detail = await postStore.fetchPostDetailAction(postId.value)
    post.value = detail
    snapshot.value = draft ?? mapPostToSnapshot(detail)
    document.title = `${snapshot.value.title || '未命名博客'} | 预览`
  } catch {
    // 若存在本地预览草稿，网络失败时仍允许继续预览。
  }
}

async function loadComments(): Promise<void> {
  if (!postId.value) return
  commentsLoadError.value = ''

  try {
    await postStore.fetchPostCommentsAction(postId.value)
  } catch {
    commentsLoadError.value =
      postStore.engagementError || '评论加载失败，请稍后重试。'
  }
}

function updateReadingState(): void {
  const scrollHeight = document.documentElement.scrollHeight - window.innerHeight
  readingProgress.value = scrollHeight > 0 ? window.scrollY / scrollHeight : 0

  const candidates = headings.value
    .map((heading) => ({
      heading,
      element: document.getElementById(heading.id),
    }))
    .filter(
      (item): item is { heading: RenderedHeading; element: HTMLElement } =>
        item.element instanceof HTMLElement,
    )
  const current = [...candidates]
    .reverse()
    .find((item) => item.element.getBoundingClientRect().top <= 160)
  activeHeadingId.value = current?.heading.id ?? candidates[0]?.heading.id ?? ''
}

function keepActiveHeadingVisible(): void {
  void nextTick(() => {
    const navigation = outlineNavRef.value
    if (!navigation || !activeHeadingId.value) return

    const activeButton = navigation.querySelector<HTMLElement>(
      `[data-heading-id="${CSS.escape(activeHeadingId.value)}"]`,
    )
    if (!activeButton) return

    const navigationBounds = navigation.getBoundingClientRect()
    const buttonBounds = activeButton.getBoundingClientRect()
    if (
      buttonBounds.top >= navigationBounds.top &&
      buttonBounds.bottom <= navigationBounds.bottom
    ) {
      return
    }

    navigation.scrollTo({
      top:
        navigation.scrollTop +
        buttonBounds.top -
        navigationBounds.top -
        (navigation.clientHeight - activeButton.offsetHeight) / 2,
      behavior: 'smooth',
    })
  })
}

function handleHeadingsChange(nextHeadings: RenderedHeading[]): void {
  headings.value = nextHeadings
  activeHeadingId.value = nextHeadings[0]?.id ?? ''
  updateReadingState()
}

function handleJumpToHeading(headingId: string): void {
  rendererRef.value?.scrollToHeading(headingId)
  activeHeadingId.value = headingId
}

function handleScrollToComments(): void {
  document.getElementById('post-comments')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

async function handleToggleLike(): Promise<void> {
  if (!postId.value || likingPost.value) return

  try {
    const nextLiked = await postStore.togglePostLikeAction(
      postId.value,
      isLiked.value,
    )
    if (postStore.currentPost) post.value = postStore.currentPost
    showToast({
      type: 'success',
      message: nextLiked ? '已点赞这篇博客。' : '已取消点赞。',
    })
  } catch {
    showToast({
      type: 'error',
      message: postStore.engagementError || '点赞操作失败，请稍后重试。',
    })
    postStore.clearEngagementErrorAction()
  }
}

async function handleToggleAuthorFollow(): Promise<void> {
  if (!canFollowAuthor.value || followingAuthorId.value) return

  try {
    const nextFollowing = await postStore.togglePostAuthorFollowAction(
      postAuthorId.value,
      isFollowingAuthor.value,
    )
    if (postStore.currentPost) post.value = postStore.currentPost
    showToast({
      type: 'success',
      message: nextFollowing
        ? `已关注 @${authorUsername.value}。`
        : `已取消关注 @${authorUsername.value}。`,
    })
  } catch {
    showToast({
      type: 'error',
      message: postStore.engagementError || '关注操作失败，请稍后重试。',
    })
    postStore.clearEngagementErrorAction()
  }
}

async function handleSubmitComment(content: string): Promise<void> {
  if (!postId.value || commentSubmitting.value) return

  try {
    await postStore.createPostCommentAction(postId.value, { content })
    if (postStore.currentPost) post.value = postStore.currentPost
    commentResetKey.value += 1
    showToast({ type: 'success', message: '评论已发送。' })
  } catch {
    showToast({
      type: 'error',
      message: postStore.engagementError || '评论发送失败，请稍后重试。',
    })
    postStore.clearEngagementErrorAction()
  }
}

async function handleReplyComment(payload: ReplyCommentPayload): Promise<void> {
  if (!postId.value || commentSubmitting.value) return

  try {
    await postStore.createPostCommentAction(postId.value, payload)
    if (postStore.currentPost) post.value = postStore.currentPost
    commentResetKey.value += 1
    showToast({ type: 'success', message: '回复已发送。' })
  } catch {
    showToast({
      type: 'error',
      message: postStore.engagementError || '回复发送失败，请稍后重试。',
    })
    postStore.clearEngagementErrorAction()
  }
}

function handleRequestDeleteComment(comment: PostComment): void {
  pendingDeleteComment.value = comment
}

function handleCancelDeleteComment(): void {
  if (!commentDeletingId.value) pendingDeleteComment.value = null
}

async function handleConfirmDeleteComment(): Promise<void> {
  const targetComment = pendingDeleteComment.value
  if (!postId.value || !targetComment || commentDeletingId.value) return

  try {
    await postStore.deletePostCommentAction(postId.value, targetComment._id)
    if (postStore.currentPost) post.value = postStore.currentPost
    pendingDeleteComment.value = null
    showToast({ type: 'success', message: '评论已删除。' })
  } catch {
    showToast({
      type: 'error',
      message: postStore.engagementError || '评论删除失败，请稍后重试。',
    })
    postStore.clearEngagementErrorAction()
  }
}

function handleEdit(): void {
  if (!isCurrentUserPostAuthor.value) return
  void router.push({ name: 'post', params: { postId: postId.value } })
}

function handleBack(): void {
  void router.push(backContext.value.to)
}

async function handleCopyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(window.location.href)
    showToast({ type: 'success', message: '预览地址已复制。' })
  } catch {
    showToast({
      type: 'error',
      message: '浏览器未允许复制，请手动复制地址栏。',
    })
  }
}

function handlePrint(): void {
  window.print()
}

function handleRetry(): void {
  void loadPreview()
}

onMounted(() => {
  void Promise.allSettled([loadPreview(), loadComments()])
  window.addEventListener('scroll', updateReadingState, { passive: true })
  window.addEventListener('resize', updateReadingState)
})

watch(activeHeadingId, keepActiveHeadingVisible)

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateReadingState)
  window.removeEventListener('resize', updateReadingState)
})
</script>

<template>
  <div class="preview-mode min-w-0 bg-background">
    <header class="preview-topbar sticky top-0 z-40 flex min-h-20 items-center justify-between border-b-4 border-primary bg-background px-4 sm:px-8">
      <div class="flex min-w-0 items-center gap-3 sm:gap-5">
        <button class="flex border-2 border-primary p-2 text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary md:hidden" type="button" aria-label="打开导航菜单" @click="emit('toggle-navigation')">
          <span class="material-symbols-outlined" aria-hidden="true">menu</span>
        </button>
        <button class="flex shrink-0 items-center gap-1.5 font-mono text-xs uppercase text-on-surface-variant hover:text-primary focus-visible:outline-4 focus-visible:outline-primary sm:gap-2" type="button" @click="handleBack">
          <span class="material-symbols-outlined text-base" aria-hidden="true">arrow_back</span>
          <span>{{ backContext.label }}</span>
        </button>
        <span class="h-8 border-l-2 border-outline-variant" aria-hidden="true"></span>
        <div class="min-w-0">
          <p class="font-mono text-xs text-on-surface-variant">阅读预览</p>
          <p class="truncate font-headline text-lg font-extrabold text-primary">{{ snapshot?.title || '未命名博客' }}</p>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:gap-3">
        <button class="hidden border-2 border-primary px-4 py-2 font-headline text-sm font-bold text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary lg:block" type="button" @click="handlePrint">打印</button>
        <button class="hidden border-2 border-primary px-4 py-2 font-headline text-sm font-bold text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary sm:block" type="button" @click="handleCopyLink">复制地址</button>
        <button v-if="isCurrentUserPostAuthor" class="border-2 border-primary bg-primary px-4 py-2 font-headline text-sm font-bold text-on-primary hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-primary" type="button" @click="handleEdit">继续编辑</button>
      </div>

      <span class="absolute bottom-0 left-0 h-1 bg-primary" :style="{ width: `${Math.round(readingProgress * 100)}%` }" aria-hidden="true"></span>
    </header>

    <section v-if="isLoading && !snapshot" class="flex min-h-screen items-center justify-center p-6">
      <div class="w-full max-w-xl border-4 border-primary p-8 text-center">
        <h1 class="font-headline text-4xl font-extrabold text-primary">正在生成阅读预览</h1>
      </div>
    </section>

    <section v-else-if="!snapshot" class="flex min-h-screen items-center justify-center p-6">
      <div class="w-full max-w-xl border-4 border-error p-8">
        <h1 class="font-headline text-4xl font-extrabold text-primary">博客内容没有加载成功</h1>
        <p class="mt-3 text-on-surface-variant">{{ postError || '请确认博客存在后重试。' }}</p>
        <button class="mt-6 w-full border-2 border-primary bg-primary px-4 py-3 font-headline font-bold text-on-primary hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-primary" type="button" @click="handleRetry">重新加载</button>
      </div>
    </section>

    <main v-else class="preview-layout gap-6 p-4 sm:p-8">
      <article class="min-w-0 border-4 border-primary bg-background">
        <div v-if="isUnsavedPreview" class="border-b-2 border-primary bg-primary px-5 py-3 font-mono text-xs text-on-primary sm:px-8">
          当前展示编辑器中的未保存版本
        </div>

        <header class="border-b-4 border-primary p-5">
          <h1 class="break-words font-headline text-4xl font-extrabold leading-none text-primary sm:text-5xl">
            {{ snapshot.title || '未命名博客' }}
          </h1>
          <p v-if="snapshot.summary" class="mt-6 max-w-4xl text-lg leading-8 text-on-surface-variant">{{ snapshot.summary }}</p>

          <div class="mt-8 border-t-2 border-outline-variant pt-5">
            <div class="flex flex-wrap items-center gap-2.5 text-xs uppercase text-on-surface-variant">
              <span v-if="isCurrentUserPostAuthor" class="border-2 border-primary bg-primary px-2.5 py-1 font-headline font-bold tracking-tight text-on-primary">{{ snapshot.visibility === 'public' ? '已发布' : '草稿' }}</span>
              <span class="font-mono">{{ categoryName }}</span>
              <span class="font-mono">{{ publishedLabel }}</span>
              <span v-for="tag in snapshot.tags" :key="tag" class="border-2 border-primary px-2.5 py-1 font-headline font-bold tracking-tight text-primary">#{{ tag }}</span>
            </div>

            <div class="mt-5 flex w-full items-center gap-3 border-t-2 border-outline-variant pt-5">
              <RouterLink
                class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
                :to="authorSpaceLocation"
                :aria-label="`查看${authorNickname}的作者空间`"
              >
                <img
                  v-if="authorAvatar"
                  class="h-12 w-12 shrink-0 border-2 border-primary object-cover"
                  :src="authorAvatar"
                  :alt="`${authorNickname}的头像`"
                />
                <span
                  v-else
                  class="material-symbols-outlined flex h-12 w-12 shrink-0 items-center justify-center border-2 border-primary"
                  aria-hidden="true"
                >person</span>
                <div class="min-w-0">
                  <p class="truncate font-headline font-bold text-primary">{{ authorNickname }}</p>
                  <p class="truncate font-mono text-xs text-on-surface-variant">@{{ authorUsername }}</p>
                </div>
              </RouterLink>

              <button
                v-if="canFollowAuthor"
                class="shrink-0 border-2 border-primary bg-background px-4 py-2 font-headline text-sm font-bold text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-outline disabled:text-outline"
                type="button"
                :aria-pressed="isFollowingAuthor"
                :disabled="followingAuthorId === postAuthorId"
                @click="handleToggleAuthorFollow"
              >
                {{ followAuthorLabel }}
              </button>
            </div>
          </div>
        </header>

        <img v-if="snapshot.cover" class="aspect-video w-full border-b-4 border-primary object-cover" :src="snapshot.cover" :alt="`《${snapshot.title || '未命名博客'}》封面`" />

        <div class="p-5 sm:p-8">
          <PostRenderer
            v-if="snapshot.contentHtml"
            ref="rendererRef"
            :content-json="snapshot.contentJson"
            :html="snapshot.contentHtml"
            @headings-change="handleHeadingsChange"
          />
          <div v-else class="border-2 border-primary p-8 text-center">
            <span class="material-symbols-outlined text-5xl text-primary" aria-hidden="true">edit_note</span>
            <h2 class="mt-3 font-headline text-2xl font-extrabold text-primary">正文还是空的</h2>
            <p class="mt-2 text-on-surface-variant">返回编辑器写下内容后，阅读版式会在这里呈现。</p>
          </div>
        </div>

        <div class="grid grid-cols-2 border-t-4 border-primary xl:hidden">
          <button
            class="flex items-center justify-center gap-2 border-r-2 border-primary px-4 py-4 font-headline font-bold hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-outline"
            type="button"
            :aria-pressed="isLiked"
            :disabled="likingPost"
            @click="handleToggleLike"
          >
            <span
              class="material-symbols-outlined like-icon"
              :class="{ 'like-icon--active': isLiked }"
              aria-hidden="true"
            >favorite</span>
            {{ likeCount }} 点赞
          </button>
          <button
            class="flex items-center justify-center gap-2 px-4 py-4 font-headline font-bold hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary"
            type="button"
            @click="handleScrollToComments"
          >
            <span class="material-symbols-outlined" aria-hidden="true">chat_bubble</span>
            {{ commentCount }} 评论
          </button>
        </div>

        <PostComments
          :comments="comments"
          :total="commentCount"
          :loading="commentsLoading"
          :submitting="commentSubmitting"
          :current-user-id="currentUserId"
          :post-author-id="postAuthorId"
          :deleting-comment-id="commentDeletingId"
          :error="commentsLoadError"
          :reset-key="commentResetKey"
          @retry="loadComments"
          @reply="handleReplyComment"
          @request-delete="handleRequestDeleteComment"
          @submit="handleSubmitComment"
        />
      </article>

      <aside class="preview-outline hidden border-4 border-primary bg-surface-container-lowest xl:sticky xl:top-28 xl:block">
        <div class="flex h-full min-h-0 flex-col">
          <header class="shrink-0 border-b-2 border-primary p-5">
            <h2 class="font-headline text-2xl font-extrabold text-primary">文章目录</h2>
          </header>
          <nav ref="outlineNavRef" class="min-h-0 flex-1 overflow-y-auto p-3" aria-label="预览目录">
          <p v-if="headings.length === 0" class="py-3 text-sm leading-6 text-on-surface-variant">正文中还没有一级至三级标题。</p>
          <button
            v-for="heading in headings"
            :key="heading.id"
            :data-heading-id="heading.id"
            class="block w-full border-l-2 px-3 py-2 text-left font-headline text-sm transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary"
            :class="[
              heading.id === activeHeadingId ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant text-on-surface-variant',
              heading.level === 2 ? 'pl-6' : heading.level === 3 ? 'pl-9' : '',
            ]"
            type="button"
            @click="handleJumpToHeading(heading.id)"
          >
            {{ heading.text }}
          </button>
          </nav>

          <footer class="grid shrink-0 grid-cols-2 border-t-4 border-primary">
            <button
              class="flex min-h-24 flex-col items-center justify-center gap-1 border-r-2 border-primary font-headline font-bold hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-outline"
              type="button"
              :aria-pressed="isLiked"
              :disabled="likingPost"
              @click="handleToggleLike"
            >
              <span
                class="material-symbols-outlined like-icon text-2xl"
                :class="{ 'like-icon--active': isLiked }"
                aria-hidden="true"
              >favorite</span>
              <span>{{ likeCount }}</span>
              <span class="font-mono text-xs">点赞</span>
            </button>
            <button
              class="flex min-h-24 flex-col items-center justify-center gap-1 font-headline font-bold hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary"
              type="button"
              @click="handleScrollToComments"
            >
              <span class="material-symbols-outlined text-2xl" aria-hidden="true">chat_bubble</span>
              <span>{{ commentCount }}</span>
              <span class="font-mono text-xs">评论</span>
            </button>
          </footer>
        </div>
      </aside>
    </main>

    <BaseConfirmDialog
      v-if="pendingDeleteComment"
      title="删除评论"
      :message="`确认删除 @${pendingDeleteComment.author.username} 发布的这条评论？删除后评论内容将不可恢复。`"
      confirm-label="确认删除"
      cancel-label="保留评论"
      destructive
      :busy="commentDeletingId === pendingDeleteComment._id"
      @cancel="handleCancelDeleteComment"
      @confirm="handleConfirmDeleteComment"
    />

  </div>
</template>

<style scoped>
.preview-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  align-items: start;
}

.preview-outline {
  height: calc(100vh - 8rem);
}

.like-icon--active {
  color: var(--color-error);
  font-variation-settings:
    'FILL' 1,
    'wght' 600,
    'GRAD' 0,
    'opsz' 24;
}

@media (max-width: 1279px) {
  .preview-layout { grid-template-columns: minmax(0, 1fr); }
}

@media print {
  .preview-topbar,
  .preview-outline,
  .fixed {
    display: none;
  }

  .preview-layout {
    display: block;
    padding: 0;
  }
}
</style>
