<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import CommentItem from './CommentItem.vue'

import type { PostCommentsEmits, PostCommentsProps } from '../type'

const props = withDefaults(defineProps<PostCommentsProps>(), {
  loading: false,
  submitting: false,
  error: '',
  resetKey: 0,
  currentUserId: '',
  postAuthorId: '',
  deletingCommentId: '',
})
const emit = defineEmits<PostCommentsEmits>()

const content = ref('')
const remainingCount = computed(() => 1000 - content.value.length)
const canSubmit = computed(
  () => Boolean(content.value.trim()) && !props.submitting,
)

function handleSubmit(): void {
  const nextContent = content.value.trim()
  if (!nextContent || props.submitting) return
  emit('submit', nextContent)
}

watch(
  () => props.resetKey,
  () => {
    content.value = ''
  },
)
</script>

<template>
  <section id="post-comments" class="border-t-4 border-primary p-5 sm:p-8 lg:p-12">
    <header class="flex flex-wrap items-end justify-between gap-3 border-b-4 border-primary pb-5">
      <div>
        <h2 class="font-headline text-3xl font-extrabold text-primary">
          读者评论
        </h2>
      </div>
      <span class="font-mono text-sm text-on-surface-variant">共 {{ total }} 条</span>
    </header>

    <form class="border-b-4 border-primary py-6" @submit.prevent="handleSubmit">
      <label class="font-headline text-sm font-bold text-primary" for="post-comment-content">
        写下评论
      </label>
      <textarea
        id="post-comment-content"
        v-model="content"
        class="mt-3 min-h-32 w-full resize-y border-2 border-primary bg-background p-4 text-on-background placeholder:text-outline focus:border-4 focus:outline-none disabled:cursor-not-allowed disabled:text-outline"
        maxlength="1000"
        placeholder="分享你的看法，最多 1000 字。"
        :disabled="submitting"
      ></textarea>
      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span class="font-mono text-xs text-on-surface-variant">还可输入 {{ remainingCount }} 字</span>
        <button
          class="border-2 border-primary bg-primary px-6 py-3 font-headline font-bold text-on-primary hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-outline disabled:bg-background disabled:text-outline"
          type="submit"
          :disabled="!canSubmit"
        >
          {{ submitting ? '正在发送…' : '发送评论' }}
        </button>
      </div>
    </form>

    <div v-if="loading" class="py-10 text-center" role="status">
      <span class="material-symbols-outlined text-4xl" aria-hidden="true">progress_activity</span>
      <p class="mt-2 font-mono text-xs text-on-surface-variant">正在加载评论</p>
    </div>
    <div v-else-if="error" class="border-b-2 border-error py-6 text-error" role="alert">
      <p>{{ error }}</p>
      <button
        class="mt-3 border-2 border-error px-4 py-2 font-headline font-bold hover:bg-error hover:text-on-error focus-visible:outline-4 focus-visible:outline-error"
        type="button"
        @click="emit('retry')"
      >
        重新加载评论
      </button>
    </div>
    <div v-else-if="comments.length" aria-live="polite">
      <CommentItem
        v-for="comment in comments"
        :key="comment._id"
        :comment="comment"
        :reset-key="resetKey"
        :root-comment-id="comment._id"
        :submitting="submitting"
        :current-user-id="currentUserId"
        :post-author-id="postAuthorId"
        :deleting-comment-id="deletingCommentId"
        @reply="emit('reply', $event)"
        @request-delete="emit('request-delete', $event)"
      />
    </div>
    <p v-else class="py-10 text-center text-on-surface-variant">
      还没有评论，来留下第一条观点。
    </p>
  </section>
</template>

<style scoped>
</style>
