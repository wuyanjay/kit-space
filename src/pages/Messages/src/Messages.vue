<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import PageIdentity from '@/components/PageIdentity'
import { useMessageStore } from '@/stores/MessageStore'

import MessageFilters from '../cpns/MessageFilters.vue'
import MessageItem from '../cpns/MessageItem.vue'

import type {
  MessageCategory,
  MessageReadFilter,
  MessagesPageEmits,
  MessageTimeFilter,
} from '../type'

const emit = defineEmits<MessagesPageEmits>()

const router = useRouter()
const messageStore = useMessageStore()
const { messages, unreadCount, isLoading } = storeToRefs(messageStore)

const activeCategory = ref<MessageCategory>('system')
const timeFilter = ref<MessageTimeFilter>('all')
const readFilter = ref<MessageReadFilter>('all')
const searchQuery = ref('')
const actionMessage = ref('')
const messageScrollElement = ref<HTMLElement | null>(null)

let desktopMediaQuery: MediaQueryList | null = null

const visibleMessages = computed(() => {
  const keyword = searchQuery.value.trim().toLocaleLowerCase('zh-CN')
  const list = Array.isArray(messages?.value) ? messages.value : []

  return list.filter((message) => {
    const matchesCategory = message.category === activeCategory.value
    const matchesTime =
      timeFilter.value === 'all' ||
      (timeFilter.value === 'three-days' && message.daysAgo <= 2) ||
      (timeFilter.value === 'week' && message.daysAgo <= 6)
    const matchesRead =
      readFilter.value === 'all' ||
      (readFilter.value === 'unread' && message.unread) ||
      (readFilter.value === 'read' && !message.unread)
    const matchesKeyword =
      !keyword ||
      [message.code, message.title, message.content]
        .join(' ')
        .toLocaleLowerCase('zh-CN')
        .includes(keyword)

    return matchesCategory && matchesTime && matchesRead && matchesKeyword
  })
})

watch(activeCategory, () => {
  actionMessage.value = ''
})

watch(
  [activeCategory, timeFilter, readFilter, searchQuery],
  async () => {
    await nextTick()
    messageScrollElement.value?.scrollTo({ top: 0, behavior: 'auto' })
    handleScrollModeChange()
  },
)

function handleScrollModeChange(): void {
  emit(
    'register-scroll-target',
    desktopMediaQuery?.matches ? messageScrollElement.value : null,
  )
}

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleSelectCategory(category: MessageCategory): void {
  activeCategory.value = category
}

function handleUpdateTimeFilter(value: MessageTimeFilter): void {
  timeFilter.value = value
}

function handleUpdateReadFilter(value: MessageReadFilter): void {
  readFilter.value = value
}

async function handleMarkRead(messageId: string): Promise<void> {
  const message = messages.value.find((item) => item.id === messageId)
  await messageStore.markMessageReadAction(messageId)
  if (message) {
    actionMessage.value = `已标记为已读：${message.title}`
    await nextTick()
    handleScrollModeChange()
  }
}

async function handleMarkAllRead(): Promise<void> {
  await messageStore.markAllMessagesReadAction()
  actionMessage.value = '已将所有未读消息标记为已读'
  await nextTick()
  handleScrollModeChange()
}

async function handleMessageAction(
  messageId: string,
  actionId: string,
): Promise<void> {
  const message = messages.value.find((item) => item.id === messageId)

  if (!message) {
    return
  }

  if (actionId === 'ignore' || actionId === 'decline') {
    await messageStore.deleteMessageAction(messageId)
    actionMessage.value = `已归档：${message.title}`
    await nextTick()
    handleScrollModeChange()
    return
  }

  await messageStore.markMessageReadAction(messageId)

  if (actionId === 'security') {
    void router.push({ name: 'setting' })
    return
  }

  if (
    (actionId === 'details' || actionId === 'view-thread') &&
    message.targetPostId
  ) {
    void router.push({
      name: 'previewPost',
      params: { postId: message.targetPostId },
      query: { from: 'messages' },
    })
    return
  }

  actionMessage.value = `已处理：${message.title}`
  await nextTick()
  handleScrollModeChange()
}

onMounted(async () => {
  await messageStore.fetchMessagesAction()
  await nextTick()
  desktopMediaQuery = window.matchMedia('(min-width: 1024px)')
  desktopMediaQuery.addEventListener('change', handleScrollModeChange)
  handleScrollModeChange()
})

onUnmounted(() => {
  desktopMediaQuery?.removeEventListener('change', handleScrollModeChange)
  emit('register-scroll-target', null)
})
</script>

<template>
  <div class="messages-page min-w-0">
    <header
      class="sticky top-0 z-30 flex h-20 items-center justify-between border-b-4 border-primary bg-background px-4 sm:px-8"
    >
      <div class="flex min-w-0 items-center gap-4">
        <button
          class="flex shrink-0 border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary md:hidden"
          type="button"
          aria-label="打开导航菜单"
          @click="handleToggleNavigation"
        >
          <span class="material-symbols-outlined" aria-hidden="true">menu</span>
        </button>
        <PageIdentity name="消息" description="查看与你有关的回声" />
      </div>

      <div class="flex items-center gap-3 sm:gap-4">
        <label class="relative hidden sm:block">
          <span class="sr-only">搜索消息</span>
          <input
            v-model="searchQuery"
            class="h-10 w-52 border-2 border-primary bg-background px-3 pr-10 font-body text-sm text-primary placeholder:text-on-surface-variant focus:outline-4 focus:outline-offset-0 focus:outline-primary lg:w-64"
            type="search"
            placeholder="搜索消息..."
          />
          <span
            class="material-symbols-outlined pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-lg text-primary"
            aria-hidden="true"
          >
            search
          </span>
        </label>
        <button
          class="relative flex border-2 border-primary p-2 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary"
          type="button"
          aria-label="切换未读消息筛选"
          @click="handleUpdateReadFilter(readFilter === 'unread' ? 'all' : 'unread')"
        >
          <span class="material-symbols-outlined" aria-hidden="true">notifications</span>
          <span
            v-if="unreadCount"
            class="absolute -top-2 -right-2 flex min-h-5 min-w-5 items-center justify-center border-2 border-primary bg-background px-1 font-headline text-xs font-bold text-primary"
          >
            {{ unreadCount }}
          </span>
        </button>
      </div>
    </header>

    <main class="messages-main flex min-h-0 flex-col">
      <label class="relative block border-b-4 border-primary p-4 sm:hidden">
        <span class="sr-only">搜索消息</span>
        <input
          v-model="searchQuery"
          class="h-11 w-full border-2 border-primary bg-background px-4 pr-11 font-body text-sm text-primary placeholder:text-on-surface-variant focus:outline-4 focus:outline-primary"
          type="search"
          placeholder="搜索消息..."
        />
        <span
          class="material-symbols-outlined pointer-events-none absolute top-1/2 right-7 -translate-y-1/2 text-primary"
          aria-hidden="true"
        >
          search
        </span>
      </label>

      <div class="messages-content grid min-h-0 flex-1 lg:grid-cols-12">
        <div class="h-full lg:col-span-3 lg:border-r-4 lg:border-primary">
          <MessageFilters
            :category="activeCategory"
            :time-filter="timeFilter"
            :read-filter="readFilter"
            :unread-count="unreadCount"
            @update:category="handleSelectCategory"
            @update:time-filter="handleUpdateTimeFilter"
            @update:read-filter="handleUpdateReadFilter"
            @mark-all-read="handleMarkAllRead"
          />
        </div>

        <section class="flex min-h-0 min-w-0 flex-col bg-surface-container-lowest lg:col-span-9" aria-label="消息列表">
          <p
            v-if="actionMessage"
            class="border-b-2 border-primary bg-primary px-5 py-2.5 font-headline text-xs font-bold tracking-tight text-on-primary sm:px-6"
            aria-live="polite"
          >
            {{ actionMessage }}
          </p>

          <div
            ref="messageScrollElement"
            class="message-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            <MessageItem
              v-for="message in visibleMessages"
              :key="message.id"
              :message="message"
              @action="handleMessageAction"
              @mark-read="handleMarkRead"
            />

            <div v-if="isLoading && !visibleMessages.length" class="p-10 text-center sm:p-14">
              <h2 class="font-headline text-2xl font-bold text-primary">正在加载消息...</h2>
            </div>

            <div v-else-if="!visibleMessages.length" class="p-10 text-center sm:p-14">
              <span class="material-symbols-outlined text-4xl text-primary" aria-hidden="true">
                mark_email_read
              </span>
              <h2 class="mt-3 font-headline text-2xl font-bold text-primary">当前没有匹配的消息</h2>
              <p class="mt-2 font-body text-sm text-on-surface-variant">
                可以切换分类、时间范围或已读状态重新查看。
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.message-scroll {
  scrollbar-width: none;
}

.message-scroll::-webkit-scrollbar {
  display: none;
}

@media (min-width: 1024px) {
  .messages-page {
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
  }

  .messages-main {
    height: calc(100vh - 80px);
    height: calc(100dvh - 80px);
  }

  .messages-content {
    overflow: hidden;
  }
}
</style>
