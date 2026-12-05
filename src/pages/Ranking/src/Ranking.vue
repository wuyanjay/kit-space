<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import PageIdentity from '@/components/PageIdentity'
import { usePostStore } from '@/stores/PostStore'

import RankingCard from '../cpns/RankingCard.vue'
import RankingHero from '../cpns/RankingHero.vue'

import type { RankingPageEmits, RankingPost } from '../type'

const emit = defineEmits<RankingPageEmits>()

const router = useRouter()
const postStore = usePostStore()
const { rankingPosts, rankingLoading } = storeToRefs(postStore)

const defaultHeroCover =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAIzOYqQJJ0d0-eMo6YN5zJ-TkdTY-Xu6frcQaWVLpN6Bn4vzX6INfjZlLd7zocEJxAqTR60ujl34wYaqPb30P1lIlzlCRJAJAKJqjpgiL_dMd-KNeqHFuuWbh1eKELsrawF0pB9wMSVknSFaJ4dDyyWyQzrYbP-ODjjj4zbxCGJvgyobAUP1_a1A7YB0JnOZkcbPA2Osr7bCql71xiziXCkB9UDyW3eicyywfF-9YhH5k335IVcgDE645GRbvH9Utml0Em4Zafc3A'

const searchQuery = ref('')
const visibleCount = ref(6)

function formatCompactViews(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`
  }
  return String(count)
}

const allRankedPosts = computed<RankingPost[]>(() => {
  const posts = Array.isArray(rankingPosts?.value) ? rankingPosts.value : []
  return posts.map((post, index) => ({
    id: post._id,
    rank: index + 1,
    category: 'technology',
    tag: (post.tags?.[0] || 'EDITORIAL').toUpperCase(),
    title: post.title,
    author: post.author?.nickname || post.author?.username || '无言创作者',
    views: formatCompactViews(post.viewCount ?? 0),
    cover: index === 0 ? post.cover || defaultHeroCover : post.cover,
    coverAlt: `${post.title} 封面`,
  }))
})

const isSearching = computed(() => searchQuery.value.trim().length > 0)

const heroPosts = computed<RankingPost[]>(() =>
  isSearching.value ? [] : allRankedPosts.value.slice(0, 3),
)

const filteredListPosts = computed<RankingPost[]>(() => {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')
  const source = isSearching.value
    ? allRankedPosts.value
    : allRankedPosts.value.slice(3)

  if (!keyword) {
    return source
  }

  return source.filter((post) =>
    [post.title, post.author, post.tag]
      .join(' ')
      .toLocaleLowerCase('zh-CN')
      .includes(keyword),
  )
})

const visibleRankingPosts = computed(() =>
  filteredListPosts.value.slice(0, visibleCount.value),
)

const hasMorePosts = computed(
  () => visibleCount.value < filteredListPosts.value.length,
)

watch(searchQuery, () => {
  visibleCount.value = 6
})

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleLoadMore(): void {
  visibleCount.value += 6
}

function handleSelectPost(postId: string): void {
  void router.push({
    name: 'previewPost',
    params: { postId },
    query: { from: 'ranking' },
  })
}

function handleOpenMessages(): void {
  void router.push({ name: 'messages' })
}

onMounted(() => {
  void postStore.fetchRankingPostsAction({ limit: 15 })
})
</script>

<template>
  <div class="min-w-0 bg-background">
    <header
      class="sticky top-0 z-30 flex h-20 items-center justify-between border-b-4 border-primary bg-background px-4 sm:px-8"
    >
      <div class="flex min-w-0 items-center gap-4 sm:gap-6">
        <button
          class="flex shrink-0 border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
          type="button"
          aria-label="打开导航菜单"
          @click="handleToggleNavigation"
        >
          <span class="material-symbols-outlined" aria-hidden="true">menu</span>
        </button>

        <PageIdentity name="排行" description="实时阅读趋势" />
      </div>

      <div class="flex shrink-0 items-center gap-2 sm:gap-4">
        <label class="relative hidden sm:block">
          <span class="sr-only">搜索排行文章</span>
          <input
            v-model="searchQuery"
            class="w-48 border-2 border-primary bg-background py-2 pr-10 pl-3 font-body text-sm text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none lg:w-64"
            type="search"
            placeholder="搜索榜单作品..."
          />
          <span
            class="material-symbols-outlined pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-on-surface-variant"
            aria-hidden="true"
          >
            search
          </span>
        </label>

        <button
          class="flex border-2 border-transparent p-2 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary"
          type="button"
          aria-label="查看消息通知"
          @click="handleOpenMessages"
        >
          <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
        </button>
      </div>
    </header>

    <main class="p-4 sm:p-8">
      <label class="relative mb-4 block sm:hidden">
        <span class="sr-only">搜索排行文章</span>
        <input
          v-model="searchQuery"
          class="h-11 w-full border-2 border-primary bg-background px-4 pr-11 font-body text-sm text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none"
          type="search"
          placeholder="搜索榜单作品..."
        />
        <span
          class="material-symbols-outlined pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-on-surface-variant"
          aria-hidden="true"
        >
          search
        </span>
      </label>

      <section aria-label="实时热度榜单">
        <div class="mb-4 flex items-center justify-between border-b-2 border-primary pb-3">
          <span class="font-headline text-sm font-bold tracking-tight uppercase text-primary">
            热度榜 TOP {{ allRankedPosts.length }}
          </span>
          <span class="font-mono text-xs text-on-surface-variant">
            按阅读与互动热度实时排序
          </span>
        </div>

        <RankingHero
          v-if="heroPosts.length"
          :posts="heroPosts"
          @select="handleSelectPost"
        />

        <div
          v-if="visibleRankingPosts.length"
          class="ranking-grid grid md:grid-cols-2 xl:grid-cols-3"
          :class="heroPosts.length ? 'mt-6' : ''"
        >
          <RankingCard
            v-for="post in visibleRankingPosts"
            :key="post.id"
            :post="post"
            @select="handleSelectPost"
          />
        </div>

        <div
          v-else-if="rankingLoading"
          class="border-4 border-primary px-6 py-12 text-center"
        >
          <h2 class="font-headline text-2xl font-bold text-primary">正在加载实时榜单...</h2>
        </div>

        <div
          v-else-if="isSearching && !visibleRankingPosts.length"
          class="border-4 border-primary px-6 py-12 text-center"
        >
          <span class="material-symbols-outlined text-4xl text-primary" aria-hidden="true">search_off</span>
          <h2 class="mt-3 font-headline text-xl font-bold text-primary">未找到匹配作品</h2>
          <p class="mt-1 font-body text-sm text-on-surface-variant">请修改关键词后重试。</p>
        </div>

        <div v-if="hasMorePosts" class="mt-6 flex justify-center">
          <button
            class="border-2 border-primary px-8 py-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
            type="button"
            @click="handleLoadMore"
          >
            加载更多
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.ranking-grid {
  gap: 2px;
  border: 4px solid var(--color-primary);
  background: var(--color-primary);
}
</style>
