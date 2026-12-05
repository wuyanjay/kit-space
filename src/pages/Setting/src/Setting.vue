<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import PageIdentity from '@/components/PageIdentity'
import { useAccountStore } from '@/stores/AccountStore'

import SettingPanel from '../cpns/SettingPanel.vue'
import { settingCardConfigs } from '../config'

import type { AccountProfileUpdate, SettingPageEmits } from '../type'

const emit = defineEmits<SettingPageEmits>()

const router = useRouter()
const accountStore = useAccountStore()
const {
  avatarUploadProgress,
  isProfileLoading,
  isProfileSaving,
  profile: accountProfile,
  profileError,
} = storeToRefs(accountStore)

const activeCardId = ref<string>()
const isLoggingOut = ref(false)
const saveSucceeded = ref(false)

const visibleSettingCards = computed(() =>
  settingCardConfigs.filter((card) => card.enabled),
)
const activeCard = computed(() =>
  visibleSettingCards.value.find((card) => card.id === activeCardId.value),
)

let previousBodyOverflow = ''

function handleToggleNavigation(): void {
  emit('toggle-navigation')
}

function handleActivateCard(cardId: string): void {
  const card = visibleSettingCards.value.find((item) => item.id === cardId)

  if (card?.expansionEnabled) {
    activeCardId.value = card.id

    if (
      card.id === 'account' &&
      !accountProfile.value.userId &&
      !isProfileLoading.value
    ) {
      void handleLoadAccountProfile()
    }
  }
}

function handleCloseCard(): void {
  activeCardId.value = undefined
}

function getMotionElements(element: Element): {
  card?: HTMLElement
  scrim?: HTMLElement
} {
  const root = element as HTMLElement

  return {
    card: root.querySelector<HTMLElement>('.expanded-card') ?? undefined,
    scrim: root.querySelector<HTMLElement>('.setting-card-scrim') ?? undefined,
  }
}

function getOffscreenTransform(): string {
  return 'translate3d(0, calc(-100% - 32px), 0)'
}

function handleCardBeforeEnter(element: Element): void {
  const { card, scrim } = getMotionElements(element)

  if (!card || !scrim) {
    return
  }

  scrim.style.opacity = '0'
  card.style.transition = 'none'
  card.style.transformOrigin = 'top left'
  card.style.transform = getOffscreenTransform()
  card.style.willChange = 'transform'
}

function handleCardEnter(element: Element, done: () => void): void {
  const { card, scrim } = getMotionElements(element)

  if (!card || !scrim) {
    done()
    return
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    scrim.style.opacity = '1'
    card.style.transform = 'translate3d(0, 0, 0)'
    card.style.willChange = 'auto'
    done()
    return
  }

  let isFinished = false
  const finish = (): void => {
    if (isFinished) {
      return
    }

    isFinished = true
    window.clearTimeout(fallbackTimer)
    card.removeEventListener('transitionend', handleTransitionEnd)
    card.style.transition = ''
    card.style.transform = ''
    card.style.willChange = 'auto'
    done()
  }
  const handleTransitionEnd = (event: TransitionEvent): void => {
    if (event.target === card && event.propertyName === 'transform') {
      finish()
    }
  }
  const fallbackTimer = window.setTimeout(finish, 520)

  card.addEventListener('transitionend', handleTransitionEnd)

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      scrim.style.transition = 'opacity 180ms ease-out'
      scrim.style.opacity = '1'
      card.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
      card.style.transform = 'translate3d(0, 0, 0)'
    })
  })
}

function handleCardLeave(element: Element, done: () => void): void {
  const { card, scrim } = getMotionElements(element)

  if (!card || !scrim) {
    done()
    return
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }

  let isFinished = false
  const finish = (): void => {
    if (isFinished) {
      return
    }

    isFinished = true
    window.clearTimeout(fallbackTimer)
    card.removeEventListener('transitionend', handleTransitionEnd)
    done()
  }
  const handleTransitionEnd = (event: TransitionEvent): void => {
    if (event.target === card && event.propertyName === 'transform') {
      finish()
    }
  }
  const fallbackTimer = window.setTimeout(finish, 440)

  card.style.willChange = 'transform'
  card.style.transition = 'transform 320ms cubic-bezier(0.4, 0, 1, 1)'
  scrim.style.transition = 'opacity 240ms ease-in'
  card.addEventListener('transitionend', handleTransitionEnd)

  window.requestAnimationFrame(() => {
    scrim.style.opacity = '0'
    card.style.transform = getOffscreenTransform()
  })
}

async function handleLoadAccountProfile(): Promise<void> {
  saveSucceeded.value = false

  try {
    await accountStore.fetchAccountProfileAction()
  } catch {
    // 具体错误由 Store 统一转换，并通过 profileError 展示。
  }
}

async function handleSaveAccountProfile(
  profile: AccountProfileUpdate,
): Promise<void> {
  saveSucceeded.value = false

  try {
    await accountStore.saveAccountProfileAction(profile)
    saveSucceeded.value = true
  } catch {
    // 保留编辑缓冲区，用户可根据 profileError 直接重试。
  }
}

async function handleLogout(): Promise<void> {
  if (isLoggingOut.value) {
    return
  }

  isLoggingOut.value = true

  try {
    await accountStore.logoutAccountAction()
  } catch {
    // 本地认证状态会在 Store 中清理，网络错误不阻止用户退出当前设备。
  } finally {
    isLoggingOut.value = false
    await router.replace('/login')
  }
}

function handleWindowKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && activeCard.value) {
    handleCloseCard()
  }
}

watch(activeCard, (card) => {
  if (card) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return
  }

  document.body.style.overflow = previousBodyOverflow
})

onMounted(() => {
  window.addEventListener('keydown', handleWindowKeydown)
  void handleLoadAccountProfile()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleWindowKeydown)
  document.body.style.overflow = previousBodyOverflow
})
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

        <PageIdentity name="设置" description="管理账号与系统偏好" />
      </div>

      <div class="flex items-center">
        <button
          class="flex border-2 border-transparent p-2 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-primary"
          type="button"
          aria-label="查看通知"
        >
          <span class="material-symbols-outlined" aria-hidden="true">
            notifications
          </span>
        </button>
      </div>
    </header>

    <main class="p-4 sm:p-8">
      <section
        class="grid grid-cols-1 border-t-4 border-l-4 border-primary md:grid-cols-2"
        aria-label="设置选项"
      >
        <SettingPanel
          v-for="card in visibleSettingCards"
          :id="card.id"
          :key="card.id"
          :index="card.index"
          :icon="card.icon"
          :title="card.title"
          :description="card.description"
          :inverted-icon="card.invertedIcon"
          :expandable="card.expansionEnabled"
          @activate="handleActivateCard"
        >
          <component
            :is="card.component"
            mode="preview"
            :profile="card.id === 'account' ? accountProfile : undefined"
            :is-loading="card.id === 'account' ? isProfileLoading : undefined"
          />
        </SettingPanel>
      </section>

      <section
        class="mt-12 border-4 border-primary p-6 sm:p-8"
        aria-labelledby="logout-title"
      >
        <div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div class="flex items-start gap-5">
            <span
              class="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-primary text-primary"
              aria-hidden="true"
            >
              <span class="material-symbols-outlined block leading-none">logout</span>
            </span>
            <div>
              <h2 id="logout-title" class="font-headline text-3xl font-bold text-primary">
                退出登录
              </h2>
              <p class="mt-3 max-w-2xl font-body text-base leading-7 text-on-surface-variant">
                结束当前设备上的登录会话，并返回身份验证页面。您的文章与账户资料不会受到影响。
              </p>
            </div>
          </div>

          <button
            class="group inline-flex shrink-0 items-center justify-between gap-8 self-start border-2 border-primary bg-background px-8 py-4 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-on-surface-variant disabled:hover:bg-background md:self-auto"
            type="button"
            :disabled="isLoggingOut"
            @click="handleLogout"
          >
            <span>{{ isLoggingOut ? '正在退出' : '确认登出' }}</span>
            <span
              class="material-symbols-outlined transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </button>
        </div>
      </section>

      <section
        class="mt-12 border-4 border-error p-6 sm:p-8"
        aria-labelledby="danger-title"
      >
        <div class="mb-4 flex items-center gap-4 text-error">
          <span
            class="flex h-14 w-14 shrink-0 items-center justify-center border-2 border-error text-error"
            aria-hidden="true"
          >
            <span class="material-symbols-outlined block leading-none">warning</span>
          </span>
          <h2 id="danger-title" class="font-headline text-3xl font-bold">
            危险区域
          </h2>
        </div>

        <div class="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <p class="max-w-2xl font-body text-base leading-7 text-on-surface-variant">
            永久注销您的账号及其相关的所有博客、草稿和评论。此操作不可撤销，请谨慎操作。
          </p>
          <button
            class="shrink-0 border-2 border-error bg-error px-8 py-4 font-headline text-sm font-bold text-on-error transition-colors hover:bg-background hover:text-error focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-error"
            type="button"
          >
            删除账户
          </button>
        </div>
      </section>
    </main>

    <Teleport to="body">
      <Transition
        :css="false"
        @before-enter="handleCardBeforeEnter"
        @enter="handleCardEnter"
        @leave="handleCardLeave"
      >
        <div
          v-if="activeCard"
          class="setting-card-backdrop fixed inset-0 z-50 flex p-3 sm:p-6 lg:p-8"
        >
          <button
            class="setting-card-scrim absolute inset-0 cursor-default"
            type="button"
            aria-label="关闭账号设置"
            @click="handleCloseCard"
          ></button>

          <section
            class="expanded-card relative z-10 m-auto flex h-full w-full max-w-6xl flex-col overflow-hidden border-4 border-primary bg-background"
            role="dialog"
            aria-modal="true"
            :aria-labelledby="`expanded-card-${activeCard.id}`"
          >
            <header
              class="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] border-b-4 border-primary bg-background"
            >
              <button
                class="group flex w-16 items-center justify-center border-r-4 border-primary text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary sm:w-20"
                type="button"
                aria-label="返回设置列表"
                @click="handleCloseCard"
              >
                <span
                  class="material-symbols-outlined transition-transform group-hover:-translate-x-1"
                  aria-hidden="true"
                >
                  arrow_back
                </span>
              </button>

              <div class="min-w-0 px-4 py-3 sm:px-8 sm:py-4">
                <div class="flex items-baseline gap-3">
                  <h2
                    :id="`expanded-card-${activeCard.id}`"
                    class="truncate font-headline text-2xl font-bold text-primary sm:text-4xl"
                  >
                    {{ activeCard.title }}
                  </h2>
                  <span class="hidden font-mono text-xs text-on-surface-variant sm:inline">
                    / 编辑并保存当前账号信息
                  </span>
                </div>
              </div>
            </header>

            <div class="expanded-card-body min-h-0 flex-1 overflow-y-auto">
              <component
                :is="activeCard.component"
                mode="expanded"
                :profile="activeCard.id === 'account' ? accountProfile : undefined"
                :is-loading="activeCard.id === 'account' ? isProfileLoading : undefined"
                :is-saving="activeCard.id === 'account' ? isProfileSaving : undefined"
                :save-error="activeCard.id === 'account' ? profileError ?? '' : undefined"
                :save-succeeded="activeCard.id === 'account' ? saveSucceeded : undefined"
                :upload-progress="activeCard.id === 'account' ? avatarUploadProgress : undefined"
                @retry="handleLoadAccountProfile"
                @save="handleSaveAccountProfile"
              />
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.setting-card-backdrop {
  isolation: isolate;
}

.setting-card-scrim {
  background: rgb(8 10 10 / 82%);
}

.expanded-card {
  backface-visibility: hidden;
  contain: layout paint;
  transform-origin: top left;
}

.expanded-card-body {
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  -webkit-overflow-scrolling: touch;
}
</style>
