<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'

import BaseConfirmDialog from '@/components/BaseConfirmDialog'
import BaseDropdown from '@/components/BaseDropdown'
import PageIdentity from '@/components/PageIdentity'
import { showToast } from '@/directives/Toast'
import { useAccountStore } from '@/stores/AccountStore'
import { useWorksStore } from '@/stores/WorksStore'

import WorkActivity from '../cpns/WorkActivity.vue'
import WorkCard from '../cpns/WorkCard.vue'
import WorksList from '../cpns/WorksList.vue'
import UserProfileCard from '../cpns/UserProfileCard.vue'

import type { BaseDropdownOption } from '@/components/BaseDropdown'
import type {
  WorkFilter,
  WorkPost,
  WorksPageEmits,
  WorksScope,
  WorksSortMode,
  WorksViewMode,
} from '../type'
import type { WorksPostRecord } from '@/stores/WorksStore'

const emit = defineEmits<WorksPageEmits>()

const route = useRoute()
const router = useRouter()
const accountStore = useAccountStore()
const worksStore = useWorksStore()
const { profile } = storeToRefs(accountStore)
const {
  deletingPostId,
  followingUserId,
  isLoading,
  posts,
  spaceUser,
  worksError,
} = storeToRefs(worksStore)

const statusOptions: BaseDropdownOption[] = [
  { id: 'published', label: '已发布' },
  { id: 'draft', label: '草稿箱' },
]

const sortOptions: BaseDropdownOption[] = [
  { id: 'newest', label: '最新发布' },
  { id: 'oldest', label: '最早发布' },
  { id: 'popular', label: '阅读最多' },
]

const activeFilter = ref<WorkFilter>('all')
const activeView = ref<WorksViewMode>('list')
const activeScope = ref<WorksScope>('all')
const sortMode = ref<WorksSortMode>('newest')
const searchQuery = ref('')
const visibleCount = ref(5)
const historyWorkIds = ref(new Set<string>())
const pendingDeleteWorkId = ref('')

const requestedUserId = computed(() => {
  const value = route.params.userId
  return typeof value === 'string' ? value.trim() : ''
})
const isOwnSpace = computed(() => !requestedUserId.value)
const works = computed<WorkPost[]>(() => posts.value.map(mapPostToWork))
const pendingDeleteWork = computed(
  () =>
    works.value.find((work) => work.id === pendingDeleteWorkId.value) ?? null,
)

const filteredWorks = computed(() => {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')

  const matches = works.value.filter((work) => {
    const matchesFilter =
      activeFilter.value === 'all' || work.status === activeFilter.value
    const matchesScope =
      activeScope.value === 'all' ||
      (activeScope.value === 'favorites' && work.favorite) ||
      (activeScope.value === 'history' && historyWorkIds.value.has(work.id))
    const matchesKeyword =
      !keyword ||
      [work.title, work.excerpt, ...(work.tags ?? [])]
        .join(' ')
        .toLocaleLowerCase('zh-CN')
        .includes(keyword)

    return matchesFilter && matchesScope && matchesKeyword
  })

  if (sortMode.value === 'oldest') {
    return [...matches].sort(
      (firstWork, secondWork) =>
        getWorkTimestamp(firstWork) - getWorkTimestamp(secondWork),
    )
  }

  if (sortMode.value === 'popular') {
    return [...matches].sort(
      (firstWork, secondWork) =>
        getViewsNumber(secondWork) - getViewsNumber(firstWork),
    )
  }

  return [...matches].sort(
    (firstWork, secondWork) =>
      getWorkTimestamp(secondWork) - getWorkTimestamp(firstWork),
  )
})

const visibleWorks = computed(() => filteredWorks.value.slice(0, visibleCount.value))
const hasMoreWorks = computed(() => visibleCount.value < filteredWorks.value.length)
const publishedCount = computed(
  () => works.value.filter((work) => work.status === 'published').length,
)
const draftCount = computed(
  () => works.value.filter((work) => work.status === 'draft').length,
)
const publishedCountLabel = computed(() =>
  String(publishedCount.value).padStart(2, '0'),
)
const draftCountLabel = computed(() =>
  String(draftCount.value).padStart(2, '0'),
)
const totalViews = computed(() =>
  works.value.reduce((total, work) => total + work.views, 0),
)
const totalViewsLabel = computed(() => formatCount(totalViews.value))
const feedbackMessage = computed(() => worksError.value)
const pageName = computed(() =>
  isOwnSpace.value ? '我的' : `@${spaceUser.value?.username || '用户'}`,
)
const pageDescription = computed(() =>
  isOwnSpace.value ? '管理你的独立表达' : '作者空间',
)
const searchLabel = computed(() =>
  isOwnSpace.value
    ? '搜索我的作品'
    : `搜索${spaceUser.value?.nickname || '该作者'}的作品`,
)
const searchPlaceholder = computed(() =>
  isOwnSpace.value
    ? '搜索我的博客...'
    : `搜索${spaceUser.value?.nickname || '作者'}的博客...`,
)
const loadingDescription = computed(() =>
  isOwnSpace.value
    ? '正在同步当前账户的公开文章与草稿。'
    : '正在同步该作者的公开博客与用户资料。',
)
const emptyTitle = computed(() =>
  isOwnSpace.value ? '当前分类暂无作品' : '这位作者尚未发布博客',
)
const emptyDescription = computed(() =>
  isOwnSpace.value
    ? '可以切换筛选条件或创建一篇新文章。'
    : '这里会展示该作者发布的公开博客。',
)
const currentViewLabel = computed(() => (activeView.value === 'table' ? '表格' : '列表'))
const currentViewIcon = computed(() =>
  activeView.value === 'table' ? 'grid_view' : 'view_list',
)
const nextViewLabel = computed(() => (activeView.value === 'table' ? '列表' : '表格'))

watch([activeFilter, activeScope, sortMode, searchQuery], () => {
  visibleCount.value = 5
})

watch(
  [requestedUserId, () => profile.value.userId],
  ([userId, currentUserId]) => {
    if (userId && currentUserId && userId === currentUserId) {
      void router.replace({ name: 'works' })
      return
    }

    activeFilter.value = 'all'
    activeScope.value = 'all'
    searchQuery.value = ''
    visibleCount.value = 5
    pendingDeleteWorkId.value = ''
    void handleLoadWorks()
  },
  { immediate: true },
)

function getViewsNumber(work: WorkPost): number {
  return work.views
}

function getWorkTimestamp(work: WorkPost): number {
  const timestamp = new Date(work.createdAt).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function formatCount(count: number): string {
  return new Intl.NumberFormat('zh-CN', {
    notation: count >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(count)
}

function formatWorkDate(value: string, includeTime = false): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(includeTime
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }
      : {}),
  }).format(date)
}

function mapPostToWork(post: WorksPostRecord): WorkPost {
  const isPublished = !isOwnSpace.value || post.visibility === 'public'

  return {
    id: post._id,
    slug: post.slug,
    status: isPublished ? 'published' : 'draft',
    title: post.title,
    excerpt: post.summary || '这篇博客尚未填写摘要。',
    cover: post.cover || undefined,
    coverAlt: post.cover ? `《${post.title}》封面` : undefined,
    publishedAt: isPublished ? formatWorkDate(post.createdAt) : undefined,
    lastEdited: isPublished
      ? undefined
      : `最后编辑 ${formatWorkDate(post.updatedAt, true)}`,
    views: post.viewCount,
    comments: post.commentCount,
    tags: post.tags,
    favorite: false,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  }
}

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleSelectScope(scope: Exclude<WorksScope, 'all'>): void {
  activeScope.value = activeScope.value === scope ? 'all' : scope
}

function handleResetFilters(): void {
  activeFilter.value = 'all'
  activeScope.value = 'all'
}

function handleSelectStatusFilter(value: string): void {
  if (value === 'all' || value === 'published' || value === 'draft') {
    activeFilter.value = value
  }
}

function handleSelectSortMode(value: string): void {
  if (value === 'newest' || value === 'oldest' || value === 'popular') {
    sortMode.value = value
  }
}

function handleToggleView(): void {
  activeView.value = activeView.value === 'table' ? 'list' : 'table'
}

function addHistoryWork(workId: string): void {
  historyWorkIds.value = new Set([...historyWorkIds.value, workId])
}

function handleViewWork(workId: string): void {
  const work = works.value.find((item) => item.id === workId)
  if (!work) {
    return
  }

  addHistoryWork(workId)
  void router.push({
    name: 'previewPost',
    params: { postId: workId },
    query: isOwnSpace.value
      ? { from: 'works' }
      : { from: 'author', authorId: requestedUserId.value },
  })
}

function handleEditWork(workId: string): void {
  if (!isOwnSpace.value) {
    return
  }

  const work = works.value.find((item) => item.id === workId)
  if (!work) {
    return
  }

  addHistoryWork(workId)
  void router.push({ name: 'post', params: { postId: workId } })
}

function handleRequestDeleteWork(workId: string): void {
  if (!isOwnSpace.value) {
    return
  }

  const work = works.value.find((item) => item.id === workId)
  if (!work || deletingPostId.value === workId) {
    return
  }

  pendingDeleteWorkId.value = workId
}

function handleCancelDelete(): void {
  if (deletingPostId.value) return
  pendingDeleteWorkId.value = ''
}

async function handleConfirmDelete(): Promise<void> {
  const work = pendingDeleteWork.value
  if (!work || deletingPostId.value) return

  try {
    await worksStore.deletePostAction(work.id)
    showToast({ type: 'success', message: `已删除《${work.title}》。` })
    pendingDeleteWorkId.value = ''
  } catch {
    // Store 统一转换错误信息，并通过 worksError 展示。
  }
}

function handleCreateWork(): void {
  void router.push({ name: 'post' })
}

function handleBackToOwnSpace(): void {
  void router.push({ name: 'works' })
}

function handleLoadMore(): void {
  visibleCount.value += 5
}

async function handleLoadWorks(): Promise<void> {
  try {
    if (requestedUserId.value) {
      await worksStore.fetchUserSpaceAction(requestedUserId.value)
      return
    }

    await worksStore.fetchCurrentUserPostsAction()
  } catch {
    // Store 统一转换错误信息，并通过 worksError 展示。
  }
}

async function handleToggleFollow(): Promise<void> {
  if (!spaceUser.value || followingUserId.value) {
    return
  }

  try {
    const isFollowing = await worksStore.toggleFollowUserAction()
    showToast({
      type: 'success',
      message: isFollowing
        ? `已关注 @${spaceUser.value.username}。`
        : `已取消关注 @${spaceUser.value.username}。`,
    })
  } catch {
    showToast({
      type: 'error',
      message: worksError.value || '关注操作失败，请稍后重试。',
    })
  }
}
</script>

<template>
  <div class="min-w-0">
    <header
      class="sticky top-0 z-30 flex h-20 items-center justify-between border-b-4 border-primary bg-background px-4 sm:px-8"
    >
      <div class="flex items-center gap-4">
        <button
          class="flex border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
          type="button"
          aria-label="打开导航菜单"
          @click="handleToggleNavigation"
        >
          <span class="material-symbols-outlined" aria-hidden="true">menu</span>
        </button>

        <PageIdentity :name="pageName" :description="pageDescription" />
      </div>

      <div class="flex items-center gap-3 sm:gap-6">
        <button
          v-if="!isOwnSpace"
          class="flex shrink-0 items-center gap-2 border-2 border-primary p-2 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-4"
          type="button"
          aria-label="返回我的空间"
          @click="handleBackToOwnSpace"
        >
          <span class="material-symbols-outlined text-lg" aria-hidden="true">arrow_back</span>
          <span class="hidden sm:inline">返回我的空间</span>
        </button>
        <button
          class="hidden border-2 border-transparent p-2 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary sm:flex"
          type="button"
          aria-label="查看通知"
        >
          <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
        </button>
        <button
          class="flex items-center gap-2 border-2 border-primary px-4 py-2 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-6"
          type="button"
          aria-label="发表博客"
          @click="handleCreateWork"
        >
          <span class="material-symbols-outlined text-lg" aria-hidden="true">add</span>
          <span class="hidden sm:inline">发表博客</span>
        </button>
      </div>
    </header>

    <main>
      <section
        class="works-stats grid border-b-4 border-primary bg-primary md:grid-cols-2 xl:grid-cols-4"
        aria-label="作品统计"
      >
        <UserProfileCard
          v-if="!isOwnSpace"
          :user="spaceUser"
          :loading="isLoading"
          :follow-loading="followingUserId === spaceUser?._id"
          @toggle-follow="handleToggleFollow"
        />
        <WorkActivity :works="works" />
        <div class="flex h-41 flex-col justify-between bg-surface-container p-5 sm:p-6 2xl:p-8">
          <span class="whitespace-nowrap font-mono text-xs text-on-surface-variant sm:text-sm">
            已发布
          </span>
          <strong class="font-headline text-5xl font-extrabold leading-none text-primary sm:text-6xl 2xl:text-7xl">
            {{ publishedCountLabel }}
          </strong>
        </div>
        <div
          v-if="isOwnSpace"
          class="flex h-41 flex-col justify-between bg-surface-container p-5 sm:p-6 2xl:p-8"
        >
          <span class="whitespace-nowrap font-mono text-xs text-on-surface-variant sm:text-sm">
            草稿箱
          </span>
          <strong class="font-headline text-5xl font-extrabold leading-none text-primary sm:text-6xl 2xl:text-7xl">
            {{ draftCountLabel }}
          </strong>
        </div>
        <div class="flex h-41 flex-col justify-between bg-surface-container p-5 sm:p-6 2xl:p-8">
          <span class="whitespace-nowrap font-mono text-xs text-on-surface-variant sm:text-sm">
            总阅读
          </span>
          <strong class="font-headline text-5xl font-extrabold leading-none text-primary sm:text-6xl 2xl:text-7xl">
            {{ totalViewsLabel }}
          </strong>
        </div>
      </section>

      <section
        class="flex flex-col gap-3 border-b-2 border-primary px-4 py-4 sm:px-8 2xl:flex-row 2xl:items-center 2xl:justify-between"
        aria-label="筛选作品"
      >
        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            v-if="isOwnSpace"
            :class="[
              'flex h-12 shrink-0 items-center border-2 border-primary px-4 font-headline text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-5',
              activeFilter === 'all' && activeScope === 'all'
                ? 'bg-primary text-on-primary'
                : 'bg-background text-primary hover:bg-primary hover:text-on-primary',
            ]"
            type="button"
            @click="handleResetFilters"
          >
            全部作品
          </button>

          <div v-if="isOwnSpace" class="w-38 shrink-0 sm:w-42">
            <BaseDropdown
              :model-value="activeFilter"
              label="状态筛选"
              placeholder="状态筛选"
              icon="filter_alt"
              :options="statusOptions"
              @update:model-value="handleSelectStatusFilter"
            />
          </div>

          <button
            v-if="isOwnSpace"
            :class="[
              'flex h-12 shrink-0 items-center gap-1.5 border-2 border-primary px-3.5 font-headline text-sm font-bold whitespace-nowrap transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-4',
              activeScope === 'favorites'
                ? 'bg-primary text-on-primary'
                : 'bg-background text-primary',
            ]"
            type="button"
            :aria-pressed="activeScope === 'favorites'"
            @click="handleSelectScope('favorites')"
          >
            <span class="material-symbols-outlined text-lg" aria-hidden="true">bookmark</span>
            <span>收藏</span>
          </button>

          <button
            v-if="isOwnSpace"
            :class="[
              'flex h-12 shrink-0 items-center gap-1.5 border-2 border-primary px-3.5 font-headline text-sm font-bold whitespace-nowrap transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary sm:px-4',
              activeScope === 'history'
                ? 'bg-primary text-on-primary'
                : 'bg-background text-primary',
            ]"
            type="button"
            :aria-pressed="activeScope === 'history'"
            @click="handleSelectScope('history')"
          >
            <span class="material-symbols-outlined text-lg" aria-hidden="true">history</span>
            <span>历史记录</span>
          </button>

          <div class="w-40 shrink-0 sm:w-44">
            <BaseDropdown
              :model-value="sortMode"
              label="作品排序方式"
              placeholder="作品排序方式"
              icon="sort"
              :options="sortOptions"
              @update:model-value="handleSelectSortMode"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
          <button
            class="flex h-12 shrink-0 items-center gap-2 border-2 border-primary bg-primary px-4 font-headline text-sm font-bold whitespace-nowrap text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            type="button"
            :aria-label="`切换为${nextViewLabel}视图`"
            @click="handleToggleView"
          >
            <span class="material-symbols-outlined text-lg" aria-hidden="true">
              {{ currentViewIcon }}
            </span>
            <span>{{ currentViewLabel }}</span>
            <span class="material-symbols-outlined text-lg" aria-hidden="true">swap_horiz</span>
          </button>

          <label class="relative min-w-48 flex-1 sm:w-64 2xl:w-72">
            <span class="sr-only">{{ searchLabel }}</span>
            <input
              v-model="searchQuery"
              class="h-12 w-full border-2 border-primary bg-background px-4 pr-11 font-body text-sm text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none sm:text-base"
              type="search"
              :placeholder="searchPlaceholder"
            />
            <span
              class="material-symbols-outlined pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-on-surface-variant"
              aria-hidden="true"
            >
              search
            </span>
          </label>
        </div>
      </section>

      <p
        v-if="feedbackMessage"
        class="border-y-2 border-primary px-4 py-3 font-mono text-xs sm:px-8"
        :class="worksError ? 'bg-error-container text-on-error-container' : 'text-on-surface-variant'"
        :role="worksError ? 'alert' : 'status'"
      >
        {{ feedbackMessage }}
      </p>

      <section
        v-if="isLoading"
        class="border-y-4 border-primary p-8 text-center sm:p-16"
        aria-live="polite"
      >
        <span class="material-symbols-outlined text-5xl text-primary" aria-hidden="true">
          progress_activity
        </span>
        <h2 class="mt-4 font-headline text-3xl font-bold text-primary">
          正在读取博客数据
        </h2>
        <p class="mt-3 font-body text-base text-on-surface-variant">
          {{ loadingDescription }}
        </p>
      </section>

      <section
        v-else-if="worksError && !works.length"
        class="border-y-4 border-error bg-error-container p-8 text-center text-on-error-container sm:p-16"
        role="alert"
      >
        <span class="material-symbols-outlined text-5xl" aria-hidden="true">error</span>
        <h2 class="mt-4 font-headline text-3xl font-bold">博客数据加载失败</h2>
        <p class="mt-3 font-body text-base">{{ worksError }}</p>
        <button
          class="mt-6 border-2 border-current px-6 py-3 font-headline text-sm font-bold transition-colors hover:bg-on-error-container hover:text-error-container focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-current"
          type="button"
          @click="handleLoadWorks"
        >
          重新加载
        </button>
      </section>

      <section
        v-else-if="visibleWorks.length && activeView === 'table'"
        class="works-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
        aria-label="作品列表"
      >
        <WorkCard
          v-for="work in visibleWorks"
          :key="work.id"
          :work="work"
          :is-deleting="deletingPostId === work.id"
          :is-owner="isOwnSpace"
          @view="handleViewWork"
          @edit="handleEditWork"
          @delete="handleRequestDeleteWork"
        />

        <button
          v-if="isOwnSpace"
          class="group flex min-h-96 flex-col items-center justify-center bg-background p-8 text-primary transition-colors hover:bg-primary hover:text-on-primary hover:outline-2 hover:outline-inset hover:outline-background focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary"
          type="button"
          @click="handleCreateWork"
        >
          <span
            class="flex h-16 w-16 items-center justify-center border-4 border-current"
            aria-hidden="true"
          >
            <span class="material-symbols-outlined block text-4xl leading-none">add</span>
          </span>
          <span class="mt-6 font-headline text-3xl font-bold">创建新文章</span>
        </button>
      </section>

      <WorksList
        v-else-if="visibleWorks.length"
        :works="visibleWorks"
        :deleting-work-id="deletingPostId"
        :is-owner="isOwnSpace"
        @view="handleViewWork"
        @edit="handleEditWork"
        @delete="handleRequestDeleteWork"
      />

      <section v-else class="border-b-4 border-primary p-8 text-center sm:p-16" aria-live="polite">
        <span class="material-symbols-outlined text-5xl text-primary" aria-hidden="true">inventory_2</span>
        <h2 class="mt-4 font-headline text-3xl font-bold text-primary">{{ emptyTitle }}</h2>
        <p class="mt-3 font-body text-base text-on-surface-variant">{{ emptyDescription }}</p>
      </section>

      <footer
        v-if="!isLoading && (!worksError || works.length)"
        class="flex justify-center p-8 sm:p-12"
      >
        <button
          class="border-4 border-primary px-8 py-4 font-headline text-xl font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:text-outline sm:px-12 sm:text-2xl"
          type="button"
          :disabled="!hasMoreWorks"
          @click="handleLoadMore"
        >
          {{ hasMoreWorks ? '加载更多' : '已显示全部' }}
        </button>
      </footer>
    </main>

    <BaseConfirmDialog
      v-if="isOwnSpace && pendingDeleteWork"
      title="永久删除博客"
      :message="`《${pendingDeleteWork.title}》删除后无法恢复，相关点赞、收藏与评论数据也会被清理。`"
      confirm-label="确认删除"
      cancel-label="保留博客"
      :busy="deletingPostId === pendingDeleteWork.id"
      destructive
      @cancel="handleCancelDelete"
      @confirm="handleConfirmDelete"
    />
  </div>
</template>

<style scoped>
.works-stats {
  gap: 4px;
}

.works-grid {
  gap: 4px;
  border-top: 4px solid var(--color-primary);
  border-bottom: 4px solid var(--color-primary);
  background: var(--color-primary);
}
</style>
