<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'

import type {
  AccountProfile,
  AccountProfileUpdate,
  AccountSettingsEmits,
  AccountSettingsProps,
} from '../../type'

const props = withDefaults(defineProps<AccountSettingsProps>(), {
  mode: 'preview',
  profile: () => ({
    userId: '',
    nickname: '',
    username: '',
    bio: '',
    email: '',
    avatarUrl: '',
    emailVerified: false,
    registeredAt: '',
  }),
  isLoading: false,
  isSaving: false,
  saveError: '',
  saveSucceeded: false,
  uploadProgress: null,
})
const emit = defineEmits<AccountSettingsEmits>()

const nickname = ref('')
const bio = ref('')
const avatarUrl = ref('')
const selectedAvatarFile = ref<File | null>(null)
const avatarValidationError = ref('')
const isDirty = ref(false)

let localAvatarUrl: string | undefined

const displayName = computed(
  () => props.profile.nickname || props.profile.username || '资料加载中',
)
const registeredAtLabel = computed(() => {
  if (!props.profile.registeredAt) {
    return '—'
  }

  const registeredAt = new Date(props.profile.registeredAt)
  if (Number.isNaN(registeredAt.getTime())) {
    return props.profile.registeredAt
  }

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(registeredAt)
})
const identityStatusTitle = computed(() =>
  props.profile.emailVerified ? '邮箱已验证' : '邮箱待验证',
)
const identityStatusDescription = computed(() =>
  props.profile.emailVerified
    ? '当前账户身份凭证有效。'
    : '请通过注册邮箱中的链接完成账户激活。',
)
const statusText = computed(() => {
  if (props.isSaving) {
    return props.uploadProgress === null
      ? '正在保存个人资料…'
      : `正在上传头像… ${props.uploadProgress}%`
  }

  if (avatarValidationError.value) {
    return avatarValidationError.value
  }

  if (props.saveError) {
    return props.saveError
  }

  if (props.saveSucceeded && !isDirty.value) {
    return '个人资料已保存。'
  }

  return isDirty.value ? '资料已修改，等待保存。' : '资料已与服务器同步。'
})
const canSubmit = computed(
  () =>
    isDirty.value &&
    !props.isLoading &&
    !props.isSaving &&
    !avatarValidationError.value,
)

function releaseLocalAvatarUrl(): void {
  if (!localAvatarUrl) {
    return
  }

  URL.revokeObjectURL(localAvatarUrl)
  localAvatarUrl = undefined
}

function syncProfile(profile: AccountProfile): void {
  releaseLocalAvatarUrl()
  nickname.value = profile.nickname
  bio.value = profile.bio
  avatarUrl.value = profile.avatarUrl
  selectedAvatarFile.value = null
  avatarValidationError.value = ''
  isDirty.value = false
}

function handleFieldInput(): void {
  isDirty.value = true
}

function handleAvatarChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file) {
    return
  }

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
  ]

  if (!allowedTypes.includes(file.type)) {
    avatarValidationError.value = '头像仅支持 JPG、PNG、GIF 或 WEBP 格式。'
    input.value = ''
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    avatarValidationError.value = '头像文件不能超过 5 MB。'
    input.value = ''
    return
  }

  releaseLocalAvatarUrl()
  localAvatarUrl = URL.createObjectURL(file)
  selectedAvatarFile.value = file
  avatarUrl.value = localAvatarUrl
  avatarValidationError.value = ''
  isDirty.value = true
}

function handleRemoveAvatar(): void {
  releaseLocalAvatarUrl()
  selectedAvatarFile.value = null
  avatarUrl.value = ''
  avatarValidationError.value = ''
  isDirty.value = true
}

function handleRetry(): void {
  emit('retry')
}

function handleSubmit(): void {
  if (!canSubmit.value) {
    return
  }

  const profile: AccountProfileUpdate = {
    nickname: nickname.value.trim(),
    bio: bio.value.trim(),
    avatarUrl: avatarUrl.value,
  }

  if (selectedAvatarFile.value) {
    profile.avatarFile = selectedAvatarFile.value
  }

  emit('save', profile)
}

watch(
  () => props.profile,
  (profile) => {
    syncProfile(profile)
  },
  { deep: true, immediate: true },
)

onUnmounted(() => {
  releaseLocalAvatarUrl()
})
</script>

<template>
  <ul
    v-if="props.mode === 'preview'"
    class="grid gap-3 font-mono text-sm text-on-surface-variant"
    :aria-busy="props.isLoading"
  >
    <li class="flex min-w-0 items-center gap-3">
      <span class="h-1 w-1 shrink-0 bg-primary" aria-hidden="true"></span>
      <span class="truncate font-bold text-primary">{{ displayName }}</span>
      <span v-if="props.profile.username" class="truncate">
        @{{ props.profile.username }}
      </span>
    </li>
    <li class="flex min-w-0 items-center gap-3">
      <span class="h-1 w-1 shrink-0 bg-primary" aria-hidden="true"></span>
      <span class="truncate">{{ props.profile.email || '正在读取账户邮箱' }}</span>
    </li>
  </ul>

  <form
    v-else
    class="account-editor"
    :aria-busy="props.isLoading || props.isSaving"
    @submit.prevent="handleSubmit"
  >
    <div
      v-if="props.isLoading"
      class="border-b-4 border-primary p-6 font-mono text-sm text-primary sm:p-8"
      role="status"
    >
      正在读取个人资料…
    </div>

    <div
      v-else-if="props.saveError && !props.profile.userId"
      class="grid gap-4 border-b-4 border-error bg-error-container p-6 text-on-error-container sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8"
      role="alert"
    >
      <p class="font-body text-sm leading-6">{{ props.saveError }}</p>
      <button
        class="border-2 border-current px-5 py-3 font-headline text-sm font-bold transition-colors hover:bg-on-error-container hover:text-error-container focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-current"
        type="button"
        @click="handleRetry"
      >
        重新加载
      </button>
    </div>

    <section
      class="grid border-b-4 border-primary xl:grid-cols-[17rem_minmax(0,1fr)]"
      aria-labelledby="profile-title"
    >
      <div class="border-b-4 border-primary p-6 xl:border-r-4 xl:border-b-0 xl:p-8">
        <h3 id="profile-title" class="font-headline text-3xl font-bold text-primary">
          个人资料
        </h3>
        <p class="mt-3 font-body text-sm leading-6 text-on-surface-variant">
          维护您在无言系统中的公开身份坐标。
        </p>

        <div class="mt-8 flex flex-wrap items-end gap-4 xl:block">
          <img
            v-if="avatarUrl"
            class="h-28 w-28 border-4 border-primary object-cover xl:h-32 xl:w-32"
            :src="avatarUrl"
            :alt="`${displayName}的当前头像`"
          />
          <div
            v-else
            class="flex h-28 w-28 items-center justify-center border-4 border-primary bg-surface-container text-primary xl:h-32 xl:w-32"
            aria-label="当前用户暂无头像"
          >
            <span class="material-symbols-outlined text-5xl" aria-hidden="true">person</span>
          </div>

          <div class="mt-4 flex flex-wrap gap-3">
            <label
              :class="[
                'inline-flex items-center gap-2 border-2 px-4 py-3 font-headline text-sm font-bold transition-colors focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-primary',
                props.isLoading || props.isSaving
                  ? 'cursor-not-allowed border-outline text-on-surface-variant'
                  : 'cursor-pointer border-primary text-primary hover:bg-primary hover:text-on-primary',
              ]"
            >
              <span class="material-symbols-outlined text-lg" aria-hidden="true">upload</span>
              更换头像
              <input
                class="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                :disabled="props.isLoading || props.isSaving"
                @change="handleAvatarChange"
              />
            </label>

            <button
              v-if="avatarUrl"
              class="border-2 border-primary px-4 py-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:border-outline disabled:text-on-surface-variant"
              type="button"
              :disabled="props.isLoading || props.isSaving"
              @click="handleRemoveAvatar"
            >
              移除头像
            </button>
          </div>
        </div>
      </div>

      <div class="min-w-0">
        <label class="account-field grid gap-4 border-b-2 border-primary p-6 xl:p-8">
          <span class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">01</span>
            昵称
          </span>
          <input
            v-model="nickname"
            class="h-14 min-w-0 border-2 border-primary bg-background px-4 font-body text-base text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none disabled:cursor-not-allowed disabled:border-outline disabled:text-on-surface-variant"
            type="text"
            name="nickname"
            maxlength="50"
            placeholder="未设置昵称时将展示用户名"
            :disabled="props.isLoading || props.isSaving"
            @input="handleFieldInput"
          />
        </label>

        <label class="account-field grid gap-4 border-b-2 border-primary p-6 xl:p-8">
          <span class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">02</span>
            用户名
          </span>
          <input
            class="h-14 min-w-0 cursor-not-allowed border-2 border-outline bg-surface-container px-4 font-body text-base text-on-surface-variant"
            type="text"
            name="username"
            :value="props.profile.username"
            disabled
          />
          <span class="font-body text-xs text-on-surface-variant">
            用户名是固定身份标识，当前不可修改。
          </span>
        </label>

        <label class="account-field grid gap-4 p-6 xl:p-8">
          <span class="flex items-start gap-3 pt-1 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">03</span>
            个人简介
          </span>
          <textarea
            v-model="bio"
            class="min-h-32 min-w-0 resize-y border-2 border-primary bg-background p-4 font-body text-base leading-7 text-primary placeholder:text-on-surface-variant focus:border-4 focus:outline-none disabled:cursor-not-allowed disabled:border-outline disabled:text-on-surface-variant"
            name="bio"
            maxlength="200"
            placeholder="用不超过 200 个字符介绍自己"
            :disabled="props.isLoading || props.isSaving"
            @input="handleFieldInput"
          ></textarea>
          <span class="justify-self-end font-mono text-xs text-on-surface-variant">
            {{ bio.length }} / 200
          </span>
        </label>
      </div>
    </section>

    <section
      class="grid border-b-4 border-primary xl:grid-cols-[17rem_minmax(0,1fr)]"
      aria-labelledby="account-title"
    >
      <div class="border-b-4 border-primary p-6 xl:border-r-4 xl:border-b-0 xl:p-8">
        <h3 id="account-title" class="font-headline text-3xl font-bold text-primary">
          账户
        </h3>
        <p class="mt-3 font-body text-sm leading-6 text-on-surface-variant">
          查看登录邮箱与当前身份凭证状态。
        </p>
      </div>

      <div class="min-w-0">
        <label class="account-field grid gap-4 border-b-2 border-primary p-6 xl:p-8">
          <span class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">04</span>
            邮箱地址
          </span>
          <input
            class="h-14 min-w-0 cursor-not-allowed border-2 border-outline bg-surface-container px-4 font-body text-base text-on-surface-variant"
            type="email"
            name="email"
            :value="props.profile.email"
            disabled
          />
          <span class="font-body text-xs text-on-surface-variant">
            当前接口暂不支持修改登录邮箱。
          </span>
        </label>

        <div class="grid gap-4 p-6 xl:p-8">
          <span class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">05</span>
            身份状态
          </span>
          <div class="grid min-h-14 grid-cols-[auto_minmax(0,1fr)] border-2 border-primary">
            <span
              class="material-symbols-outlined flex items-center border-r-2 border-primary p-4"
              aria-hidden="true"
            >
              {{ props.profile.emailVerified ? 'verified_user' : 'mark_email_unread' }}
            </span>
            <div class="flex min-w-0 flex-col justify-center px-4 py-3">
              <p class="font-headline text-sm font-bold text-primary">
                {{ identityStatusTitle }}
              </p>
              <p class="mt-1 font-body text-sm text-on-surface-variant">
                {{ identityStatusDescription }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section
      class="grid xl:grid-cols-[17rem_minmax(0,1fr)]"
      aria-labelledby="account-info-title"
    >
      <div class="border-b-4 border-primary p-6 xl:border-r-4 xl:border-b-0 xl:p-8">
        <h3 id="account-info-title" class="font-headline text-3xl font-bold text-primary">
          账户信息
        </h3>
        <p class="mt-3 font-body text-sm leading-6 text-on-surface-variant">
          由系统生成的只读账户记录。
        </p>
      </div>

      <dl class="min-w-0">
        <div class="grid gap-4 border-b-2 border-primary p-6 xl:p-8">
          <dt class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">06</span>
            用户 ID
          </dt>
          <dd class="flex min-h-14 min-w-0 items-center break-all border-2 border-outline bg-surface-container px-4 font-mono text-sm text-on-surface-variant">
            {{ props.profile.userId || '—' }}
          </dd>
        </div>
        <div class="grid gap-4 p-6 xl:p-8">
          <dt class="flex items-center gap-3 font-mono text-xs font-bold text-primary">
            <span class="bg-primary px-2 py-1 text-on-primary">07</span>
            注册时间
          </dt>
          <dd class="flex min-h-14 min-w-0 items-center border-2 border-outline bg-surface-container px-4 font-mono text-sm text-on-surface-variant">
            {{ registeredAtLabel }}
          </dd>
        </div>
      </dl>
    </section>

    <footer class="account-editor__actions sticky bottom-0 z-10 grid border-t-4 border-primary bg-background sm:grid-cols-[minmax(0,1fr)_auto]">
      <div
        class="flex min-h-16 items-center px-6 font-mono text-xs lg:px-8"
        :class="props.saveError || avatarValidationError ? 'text-error' : 'text-on-surface-variant'"
        :role="props.saveError || avatarValidationError ? 'alert' : 'status'"
      >
        {{ statusText }}
      </div>
      <button
        class="min-h-16 border-t-4 border-primary bg-primary px-10 font-headline text-sm font-bold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-inset focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-container disabled:text-on-surface-variant disabled:hover:bg-surface-container sm:border-t-0 sm:border-l-4"
        type="submit"
        :disabled="!canSubmit"
      >
        {{ props.isSaving ? '正在保存…' : '保存更改  →' }}
      </button>
    </footer>
  </form>
</template>

<style scoped>
.account-editor {
  min-width: 0;
}

.account-field input,
.account-field textarea {
  box-sizing: border-box;
  transition: border-width 100ms linear;
}
</style>
