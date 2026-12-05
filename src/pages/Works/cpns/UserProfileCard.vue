<script setup lang="ts">
import { computed } from 'vue'

import type {
  UserProfileCardEmits,
  UserProfileCardProps,
} from '../type'

const props = withDefaults(defineProps<UserProfileCardProps>(), {
  loading: false,
  followLoading: false,
})
const emit = defineEmits<UserProfileCardEmits>()

const displayName = computed(
  () => props.user?.nickname || props.user?.username || '正在读取用户',
)
const followLabel = computed(() => {
  if (props.followLoading) {
    return props.user?.isFollowing ? '取消中' : '关注中'
  }

  return props.user?.isFollowing ? '已关注' : '关注'
})

function formatCount(count: number): string {
  return new Intl.NumberFormat('zh-CN', {
    notation: count >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(count)
}

function handleToggleFollow(): void {
  if (!props.user || props.loading || props.followLoading) {
    return
  }

  emit('toggle-follow')
}
</script>

<template>
  <article class="flex h-41 min-w-0 flex-col bg-surface-container p-6 sm:p-8">
    <div v-if="props.user" class="flex min-w-0 items-start gap-2">
      <img
        v-if="props.user.avatar"
        class="h-12 w-12 shrink-0 border-2 border-primary object-cover"
        :src="props.user.avatar"
        :alt="`${displayName}的头像`"
      />
      <span
        v-else
        class="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-primary text-primary"
        aria-hidden="true"
      >
        <span class="material-symbols-outlined">person</span>
      </span>

      <div class="min-w-0 flex-1">
        <p class="truncate font-headline text-base font-extrabold text-primary">
          {{ displayName }}
        </p>
        <p class="mt-1 truncate font-mono text-xs text-on-surface-variant">
          @{{ props.user.username }}
        </p>
      </div>

    </div>

    <div v-else class="flex items-center gap-3" aria-live="polite">
      <span
        class="material-symbols-outlined flex h-14 w-14 shrink-0 items-center justify-center border-2 border-outline text-outline"
        aria-hidden="true"
      >
        {{ props.loading ? 'progress_activity' : 'person_off' }}
      </span>
      <p class="font-mono text-xs text-on-surface-variant">
        {{ props.loading ? '正在读取用户资料' : '无法读取用户资料' }}
      </p>
    </div>

    <div
      v-if="props.user"
      class="mt-auto flex items-center justify-between gap-2 border-t-2 border-outline-variant pt-3"
    >
      <button
        class="shrink-0 border-2 border-primary px-2 py-1 font-headline text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-outline disabled:text-outline"
        type="button"
        :aria-pressed="Boolean(props.user.isFollowing)"
        :disabled="props.followLoading"
        @click="handleToggleFollow"
      >
        {{ followLabel }}
      </button>
      <p class="whitespace-nowrap font-mono text-xs text-on-surface-variant">
        粉丝
        <strong class="ml-1 text-sm text-primary">
          {{ formatCount(props.user.followersCount) }}
        </strong>
      </p>
      <p class="whitespace-nowrap border-l-2 border-outline-variant pl-2 font-mono text-xs text-on-surface-variant">
        关注
        <strong class="ml-1 text-sm text-primary">
          {{ formatCount(props.user.followingCount) }}
        </strong>
      </p>
    </div>
  </article>
</template>

<style scoped>
</style>
