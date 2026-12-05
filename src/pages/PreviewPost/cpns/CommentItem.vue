<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import type { CommentItemEmits, CommentItemProps } from '../type'

const props = withDefaults(defineProps<CommentItemProps>(), {
  depth: 0,
  resetKey: 0,
  rootCommentId: '',
  submitting: false,
  currentUserId: '',
  postAuthorId: '',
  deletingCommentId: '',
})
const emit = defineEmits<CommentItemEmits>()

const replying = ref(false)
const replyContent = ref('')

const authorName = computed(
  () => props.comment.author.nickname || props.comment.author.username,
)
const authorSpaceLocation = computed(() =>
  props.comment.author._id === props.currentUserId
    ? { name: 'works' }
    : { name: 'works', params: { userId: props.comment.author._id } },
)
const remainingCount = computed(() => 1000 - replyContent.value.length)
const canSubmitReply = computed(
  () => Boolean(replyContent.value.trim()) && !props.submitting,
)
const resolvedRootCommentId = computed(
  () => props.rootCommentId || props.comment._id,
)
const canDelete = computed(
  () =>
    !props.comment.isDeleted &&
    Boolean(props.currentUserId) &&
    (props.currentUserId === props.postAuthorId ||
      props.currentUserId === props.comment.author._id),
)
const createdAtLabel = computed(() => {
  const date = new Date(props.comment.createdAt)
  if (Number.isNaN(date.getTime())) return props.comment.createdAt
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
})

function handleToggleReply(): void {
  replying.value = !replying.value
  if (!replying.value) replyContent.value = ''
}

function handleSubmitReply(): void {
  const content = replyContent.value.trim()
  if (!content || props.submitting) return

  emit('reply', {
    content,
    parent: resolvedRootCommentId.value,
    replyTo: props.comment.author._id,
  })
}

watch(
  () => props.resetKey,
  () => {
    replying.value = false
    replyContent.value = ''
  },
)
</script>

<template>
  <article class="border-t-2 border-primary py-5 first:border-t-0">
    <header class="flex items-start gap-3">
      <RouterLink
        class="shrink-0 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
        :to="authorSpaceLocation"
        :aria-label="`查看${authorName}的作者空间`"
      >
        <img
          v-if="comment.author.avatar"
          class="h-11 w-11 border-2 border-current object-cover"
          :src="comment.author.avatar"
          :alt="`${authorName}的头像`"
        />
        <span
          v-else
          class="material-symbols-outlined flex h-11 w-11 items-center justify-center border-2 border-current"
          aria-hidden="true"
        >
          person
        </span>
      </RouterLink>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <RouterLink
            class="font-headline font-bold text-primary hover:underline hover:decoration-4 hover:underline-offset-4 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
            :to="authorSpaceLocation"
          >
            {{ authorName }}
          </RouterLink>
          <time class="font-mono text-xs text-on-surface-variant" :datetime="comment.createdAt">
            {{ createdAtLabel }}
          </time>
        </div>
        <p class="mt-2 whitespace-pre-wrap break-words leading-7" :class="comment.isDeleted ? 'text-outline' : 'text-on-background'">
          <span v-if="comment.replyTo" class="mr-2 font-mono text-xs text-on-surface-variant">
            回复 @{{ comment.replyTo.nickname || comment.replyTo.username }}
          </span>
          {{ comment.content }}
        </p>
        <div v-if="!comment.isDeleted" class="mt-3 flex flex-wrap items-center gap-4">
          <button
            class="border-b-2 border-primary font-mono text-xs text-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary"
            type="button"
            :aria-expanded="replying"
            @click="handleToggleReply"
          >
            {{ replying ? '取消回复' : '回复评论' }}
          </button>
          <button
            v-if="canDelete"
            class="border-b-2 border-error font-mono text-xs text-error hover:bg-error hover:text-on-error focus-visible:outline-4 focus-visible:outline-error disabled:cursor-not-allowed disabled:border-outline disabled:text-outline"
            type="button"
            :disabled="deletingCommentId === comment._id"
            @click="emit('request-delete', comment)"
          >
            {{ deletingCommentId === comment._id ? '正在删除…' : '删除评论' }}
          </button>
        </div>

        <form v-if="replying" class="mt-4 border-2 border-primary p-3" @submit.prevent="handleSubmitReply">
          <label
            class="font-mono text-xs uppercase text-on-surface-variant"
            :for="`comment-reply-${comment._id}`"
          >
            回复 @{{ authorName }}
          </label>
          <textarea
            :id="`comment-reply-${comment._id}`"
            v-model="replyContent"
            class="mt-2 min-h-24 w-full resize-y border-2 border-primary bg-background p-3 text-on-background placeholder:text-outline focus:border-4 focus:outline-none"
            maxlength="1000"
            :placeholder="`写下对 @${authorName} 的回复`"
          ></textarea>
          <div class="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span class="font-mono text-xs text-on-surface-variant">
              还可输入 {{ remainingCount }} 字
            </span>
            <button
              class="border-2 border-primary bg-primary px-4 py-2 font-headline text-sm font-bold text-on-primary hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-outline disabled:bg-background disabled:text-outline"
              type="submit"
              :disabled="!canSubmitReply"
            >
              {{ submitting ? '正在发送…' : '发送回复' }}
            </button>
          </div>
        </form>
      </div>
    </header>

    <div
      v-if="comment.replies.length"
      class="mt-4 border-l-2 border-primary pl-4 sm:ml-11 sm:pl-6"
      aria-label="评论回复"
    >
      <CommentItem
        v-for="reply in comment.replies"
        :key="reply._id"
        :comment="reply"
        :depth="depth + 1"
        :reset-key="resetKey"
        :root-comment-id="resolvedRootCommentId"
        :submitting="submitting"
        :current-user-id="currentUserId"
        :post-author-id="postAuthorId"
        :deleting-comment-id="deletingCommentId"
        @reply="emit('reply', $event)"
        @request-delete="emit('request-delete', $event)"
      />
    </div>
  </article>
</template>

<style scoped>
</style>
