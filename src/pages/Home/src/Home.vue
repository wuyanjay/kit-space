<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import BrandMark from '@/components/BrandMark'
import { useAccountStore } from '@/stores/AccountStore'
import { usePostStore } from '@/stores/PostStore'

import ArticleCard from '../cpns/ArticleCard.vue'
import TopBar from '../cpns/TopBar.vue'

import type { BlogArticle, HomePageEmits } from '../type'

const emit = defineEmits<HomePageEmits>()

const router = useRouter()
const accountStore = useAccountStore()
const postStore = usePostStore()
const { profile } = storeToRefs(accountStore)
const { homePosts, homeLoading } = storeToRefs(postStore)

const defaultAvatars = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBRYxpxZOkkwBv8VIAQLXpWkg4M6T5RIWvhCm_1iKs0gdOPxodkbDjs6LLkgjprs2vVa571reOuji5I7Ql5DEhxmY_eYlRFVxp6JjlC4ha_smVxo4bze4oDxLHitk0Dx87R0B_UkoxNjLgxAijMJkJeTsO_GMg-BgXBFBFnoSGsrnRDnd7uKR5utjo1l2uoFUk2K4-bxTJXcS70-U-4lnui4UohbGFuTH8UhXPwa4-ZJmLEs5v5UeHH6giUehFLfbhxvqB8LHztNKE',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuBXI9S-UqnG6dAybZ8jae37U9Y4fQMAsSIYO0VBZIt_ulhKeJknFxr6QCglAjjv6wUKY8U7JBxg9dWJI_gy71Img7vSJnOX6ivJQJCaTVyO3miKHu7jTvXcEyAdy1z1ugjnpniISW5TpNEtKcAZKwjKvDJ3nDsOJVsxizp5-dW8WDkHUoi6-TkFSbLZ-be2h2dbm3i6K2PJnuizTiLWGrUtjNKbuc0nHOMNS0Ve4k4Y0TAn0YA6Czo5vUxe1XWYCetCaC9AiWjGckw',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDsy_zVsKFCWMk1cP8zi0HlTPuvPHf48plLefWNi6yM-hhxOWr3_CCaztL4tGdrOk67Vko2MOh3M-LJJCxTvag6uZy7Gb3XjvNwqPSC5mYZhXUarxIdRE-jv9QrQsIWP0gtWeicgM2thCS-lYmf8Q1fZkkLJEndXNirDbr_7URcCD1IZIxjPK9Nh5qUqoMgfaoMOjPpdyyjnxsm5MqPyb4k3vNpOkyxEMReHpzo-cAYz8HWBVo8-JtZpyX2RMgqJPWVcQOQQ_7mq_s',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCs9unQuALdvz3BmQfLHVYNdg2KMUA3Kg47MyFXXxvxs8XGPp3CXfMNVlr-ZXDKeqSw-qeoU_lZk4E1FypgMVn77plOoPZjNs15T3uwhQyDNv20jm5CQ7sAWs1SpvSFxcGybiPHlMThaoKK5B2clpHXq0MkSa0Pi9uPZ7-JSveBmYuZt4yjGO1Dv7M5m_VwxiN686UC9AS9Ft6oB8467s2Nc4jGl049OdE1WKwAPKwMqmnFoR-fNrGNQdUKAjbCTOkgH3lUGqXyY8M',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCMr_YhKMgjnSx0fJ6ofmE-Czo0BkXZshWrhxAti5hkVOzriuiw41lvikjBEyw5GdLE0dMRUyipwDYDR7cVZRfYjFrTRTMS5DAbp8U4aZ9xKL1RcQGBJd54no5cNnaCwnPAaFQ6HY3WJ3ekRuDl6DXQO4NTSe37TwjVb1bbqmUGkyhU-JBPHXpyxHakpHcx5TgCV0-j03L7rUsYFI1RfB8MWQ8nAcswuTpanqnDqnfPl7xiJe0ZvIUkQpbznzocH2kt02R_DqjDBo8',
]

const searchQuery = ref('')
const articleOffset = ref(0)

const BATCH_SIZE = 5

const preferredOrderTitles = [
  '消解：现代建筑中的留白哲学',
  '数字排版的权力斗争',
  '算法时代的个人书写',
  '2024 年度无言宣言：文字是唯一的武器',
  '机械打字机的回响',
]

const mappedArticles = computed<BlogArticle[]>(() => {
  const posts = Array.isArray(homePosts?.value) ? [...homePosts.value] : []

  posts.sort((a, b) => {
    const indexA = preferredOrderTitles.findIndex((t) => a.title.includes(t))
    const indexB = preferredOrderTitles.findIndex((t) => b.title.includes(t))
    if (indexA !== -1 && indexB !== -1) return indexA - indexB
    if (indexA !== -1) return -1
    if (indexB !== -1) return 1
    return 0
  })

  return posts.map((post, index) => {
    const dateStr = post.createdAt ? post.createdAt.slice(0, 10) : '2026-10-30'
    const readMins = String(Math.max(1, post.readTime || 5)).padStart(2, '0')
    const isCurrentUserAuthor =
      (Boolean(profile.value.userId) &&
        profile.value.userId === post.author?._id) ||
      (Boolean(profile.value.username) &&
        profile.value.username === post.author?.username)
    const resolvedAuthorName =
      (isCurrentUserAuthor ? profile.value.nickname : '') ||
      post.author?.nickname ||
      post.author?.username ||
      '无言创作者'
    const resolvedAvatar =
      (isCurrentUserAuthor ? profile.value.avatarUrl : '') ||
      post.author?.avatar ||
      defaultAvatars[index % defaultAvatars.length]

    return {
      id: post._id,
      author: {
        name: resolvedAuthorName,
        handle: `@${post.author?.username || 'wuyan_author'}`,
        avatar: resolvedAvatar,
        avatarAlt: `${resolvedAuthorName}的头像`,
      },
      title: post.title,
      excerpt: post.summary || '点击进入阅读完整文章内容。',
      tags: post.tags?.length ? post.tags : ['EDITORIAL'],
      publishedAt: dateStr,
      readTime: `${readMins} MIN`,
      featured: false,
    }
  })
})

const rotatedArticles = computed<BlogArticle[]>(() => {
  const source = mappedArticles.value
  if (!source.length) {
    return []
  }
  const rotated = source.map(
    (_article, index) => source[(index + articleOffset.value) % source.length],
  )
  const batch = rotated.slice(0, BATCH_SIZE)
  return batch.map((article, index) => {
    const isFeaturedSlot = batch.length === BATCH_SIZE && index === 3
    return {
      ...article,
      featured: isFeaturedSlot,
      readTime: isFeaturedSlot ? 'MANIFESTO' : article.readTime,
    }
  })
})

const filteredArticles = computed<BlogArticle[]>(() => {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')

  if (!keyword) {
    return rotatedArticles.value
  }

  const matched = mappedArticles.value.filter((article) => {
    const searchableContent = [
      article.title,
      article.excerpt,
      article.author.name,
      article.author.handle,
      ...article.tags,
    ]
      .join(' ')
      .toLocaleLowerCase('zh-CN')

    return searchableContent.includes(keyword)
  })

  return matched.map((article, index) => {
    const isFeaturedSlot = matched.length === BATCH_SIZE && index === 3
    return {
      ...article,
      featured: isFeaturedSlot,
      readTime: isFeaturedSlot ? 'MANIFESTO' : article.readTime,
    }
  })
})

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleChangeBatch(): void {
  if (!mappedArticles.value.length) {
    return
  }
  articleOffset.value = (articleOffset.value + 1) % mappedArticles.value.length
}

function handleBackToTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function handleSelectArticle(articleId: string): void {
  void router.push({
    name: 'previewPost',
    params: { postId: articleId },
    query: { from: 'home' },
  })
}

onMounted(() => {
  void postStore.fetchHomePostsAction()
})
</script>

<template>
  <div class="min-w-0">
    <TopBar v-model="searchQuery" @toggle-navigation="handleToggleNavigation" />

    <main class="p-4 sm:p-8">
      <section
        v-if="filteredArticles.length"
        class="article-grid grid grid-flow-dense grid-cols-1 border-2 border-primary bg-primary lg:grid-cols-2 xl:grid-cols-3"
        aria-label="文章列表"
      >
        <ArticleCard
          v-for="article in filteredArticles"
          :key="article.id"
          :article="article"
          @select="handleSelectArticle"
        />
      </section>

      <section
        v-else-if="homeLoading"
        class="border-4 border-primary p-8 sm:p-16"
        aria-live="polite"
      >
        <h1 class="font-headline text-3xl font-extrabold text-primary sm:text-4xl">
          正在加载首页内容...
        </h1>
      </section>

      <section
        v-else
        class="border-4 border-primary p-8 sm:p-16"
        aria-live="polite"
      >
        <h1 class="font-headline text-4xl font-extrabold text-primary sm:text-5xl">
          没有找到匹配的文章
        </h1>
        <p class="mt-4 max-w-2xl text-lg leading-8 text-on-surface">
          尝试缩短关键词，或搜索作者、主题和标签。
        </p>
      </section>
    </main>

    <footer
      class="flex flex-col gap-8 border-t-4 border-primary p-8 lg:flex-row lg:items-center lg:justify-between"
    >
      <div class="space-y-2">
        <BrandMark align="start" />
        <p class="font-mono text-xs text-on-surface-variant">
          代码无言，逻辑有言
        </p>
      </div>

      <div class="flex flex-col gap-4 sm:flex-row">
        <button
          class="border-2 border-primary bg-primary px-8 py-3 font-headline text-sm font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:bg-background disabled:text-outline"
          type="button"
          :disabled="!mappedArticles.length"
          @click="handleChangeBatch"
        >
          换一批
        </button>

        <button
          class="border-2 border-primary bg-background px-8 py-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
          type="button"
          @click="handleBackToTop"
        >
          回到顶部
        </button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.article-grid {
  gap: 2px;
}
</style>
