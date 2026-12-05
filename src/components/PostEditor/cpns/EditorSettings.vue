<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import BaseDropdown from '@/components/BaseDropdown'

import type { BaseDropdownOption } from '@/components/BaseDropdown'
import type {
  EditorSettingsEmits,
  EditorSettingsProps,
} from '../type'

const props = withDefaults(defineProps<EditorSettingsProps>(), {
  categoriesLoading: false,
  categoriesError: null,
  saving: false,
  uploading: false,
  uploadProgress: null,
})

const emit = defineEmits<EditorSettingsEmits>()

const tagDraft = ref('')
const tagError = ref('')
const coverError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const localCoverUrl = ref('')

const coverSource = computed(() => localCoverUrl.value || props.snapshot.cover)

watch(
  () => props.snapshot.cover,
  (nextCover) => {
    if (nextCover !== localCoverUrl.value) {
      localCoverUrl.value = ''
    }
  },
)
const visibilityOptions: BaseDropdownOption[] = [
  { id: 'private', label: '私密 / 保存草稿' },
  { id: 'public', label: '公开 / 发布博客' },
]
const visibilityLabel = computed(
  () =>
    visibilityOptions.find((option) => option.id === props.snapshot.visibility)
      ?.label ?? '私密 / 保存草稿',
)
const categoryOptions = computed<BaseDropdownOption[]>(() => [
  { id: '', label: props.categoriesLoading ? '分类加载中...' : '不设置分类' },
  ...props.categories.map((category) => ({
    id: category.id,
    label: `${'—'.repeat(category.level)} ${category.label}`.trim(),
  })),
])
const submitLabel = computed(() =>
  props.saveStatus === 'saved'
    ? '已保存'
    : props.snapshot.visibility === 'public'
      ? '发布博客'
      : '保存草稿',
)

function handleTextField(
  field: 'summary',
  event: Event,
): void {
  const element = event.target as HTMLTextAreaElement
  emit('change', { [field]: element.value })
}

function handleVisibility(value: string): void {
  if (value === 'private' || value === 'public') {
    emit('change', { visibility: value })
  }
}

function handleCategory(value: string): void {
  emit('change', { categoryId: value })
}

function handleAddTag(): void {
  const value = tagDraft.value.trim()
  tagError.value = ''

  if (!value) return
  if (value.length > 20) {
    tagError.value = '单个标签不能超过 20 个字符。'
    return
  }
  if (props.snapshot.tags.length >= 10) {
    tagError.value = '一篇博客最多添加 10 个标签。'
    return
  }
  if (props.snapshot.tags.includes(value)) {
    tagDraft.value = ''
    return
  }

  emit('change', { tags: [...props.snapshot.tags, value] })
  tagDraft.value = ''
}

function handleRemoveTag(tag: string): void {
  emit('change', {
    tags: props.snapshot.tags.filter((item) => item !== tag),
  })
}

function handleOpenCoverPicker(): void {
  fileInput.value?.click()
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(new Error('封面图片读取失败'))
    reader.readAsDataURL(file)
  })
}

async function handleCoverChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file) return
  coverError.value = ''

  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    coverError.value = '仅支持 JPG、PNG、GIF 或 WEBP 图片。'
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    coverError.value = '封面图片不能超过 5 MB。'
    return
  }

  try {
    localCoverUrl.value = await readFileAsDataUrl(file)
    emit('cover-file', file, localCoverUrl.value)
  } catch {
    coverError.value = '封面图片读取失败，请重新选择。'
  }
}

function handleRemoveCover(): void {
  localCoverUrl.value = ''
  coverError.value = ''
  emit('cover-file', null, '')
  emit('change', { cover: '' })
}
</script>

<template>
  <aside class="editor-side-panel border-4 border-primary bg-surface-container-lowest">
    <div class="border-b-2 border-primary p-5">
      <h2 class="font-headline text-2xl font-extrabold text-primary">博客设置</h2>
    </div>

    <div class="space-y-5 p-5">
      <div>
        <span class="field-label mb-2">可见性</span>
        <BaseDropdown
          :model-value="snapshot.visibility"
          :options="visibilityOptions"
          label="可见性"
          @update:model-value="handleVisibility"
        />
      </div>

      <label class="field-label" for="post-summary">摘要 / 最多 300 字</label>
      <textarea
        id="post-summary"
        class="field-control min-h-28 resize-y"
        maxlength="300"
        placeholder="用一段话告诉读者这篇博客讲什么"
        :value="snapshot.summary"
        @input="handleTextField('summary', $event)"
      />

      <div>
        <div class="mb-2 flex items-center justify-between gap-3">
          <span class="field-label">分类</span>
          <button
            v-if="categoriesError"
            class="font-mono text-xs text-primary underline focus-visible:outline-4 focus-visible:outline-primary"
            type="button"
            @click="emit('retry-categories')"
          >
            重试
          </button>
        </div>
        <BaseDropdown
          :disabled="categoriesLoading"
          :model-value="snapshot.categoryId"
          :options="categoryOptions"
          label="分类"
          placeholder="不设置分类"
          @update:model-value="handleCategory"
        />
        <p v-if="categoriesError" class="mt-2 text-xs text-error">{{ categoriesError }}</p>
      </div>

      <div>
        <label class="field-label" for="post-tag">标签 / 最多 10 个</label>
        <div class="mt-2 flex gap-2">
          <input
            id="post-tag"
            v-model="tagDraft"
            class="field-control min-w-0 flex-1"
            maxlength="20"
            placeholder="输入后按回车"
            @keydown.enter.prevent="handleAddTag"
          />
          <button
            class="border-2 border-primary px-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary"
            type="button"
            @click="handleAddTag"
          >
            添加
          </button>
        </div>
        <div v-if="snapshot.tags.length" class="mt-3 flex flex-wrap gap-2">
          <span v-for="tag in snapshot.tags" :key="tag" class="flex items-center gap-2 border border-primary px-2 py-1 font-mono text-xs text-primary">
            #{{ tag }}
            <button class="tag-remove" type="button" :aria-label="`删除标签 ${tag}`" @click="handleRemoveTag(tag)">×</button>
          </span>
        </div>
        <p v-if="tagError" class="mt-2 text-xs text-error">{{ tagError }}</p>
      </div>

      <div>
        <span class="field-label">封面图 / 最大 5 MB</span>
        <input
          ref="fileInput"
          class="sr-only"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          @change="handleCoverChange"
        />
        <div class="mt-2 border-2 border-primary">
          <img v-if="coverSource" class="aspect-video w-full object-cover" :src="coverSource" alt="博客封面预览" />
          <div v-else class="flex aspect-video flex-col items-center justify-center gap-2 p-6 text-center">
            <span class="material-symbols-outlined text-4xl text-primary" aria-hidden="true">image</span>
            <span class="font-headline text-sm font-bold text-primary">尚未设置封面</span>
          </div>
          <div class="grid grid-cols-2 border-t-2 border-primary">
            <button class="cover-action border-r-2 border-primary" type="button" @click="handleOpenCoverPicker">
              {{ coverSource ? '更换封面' : '上传封面' }}
            </button>
            <button class="cover-action" type="button" :disabled="!coverSource" @click="handleRemoveCover">移除封面</button>
          </div>
        </div>
        <p v-if="coverError" class="mt-2 text-xs text-error">{{ coverError }}</p>
      </div>
    </div>

    <div class="border-t-2 border-primary p-5">
      <div class="mb-4 flex flex-col items-start gap-2 font-mono text-xs text-on-surface-variant">
        <span>{{ wordCount }} 字</span>
        <span>{{ visibilityLabel }}</span>
      </div>
      <p v-if="uploading" class="mb-3 font-mono text-xs text-primary">图片上传中 {{ uploadProgress ?? 0 }}%</p>
      <button
        class="w-full border-2 border-primary bg-primary px-4 py-3 font-headline text-sm font-extrabold text-on-primary transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:bg-outline disabled:text-surface"
        type="button"
        :disabled="saving || uploading || saveStatus === 'saved'"
        @click="emit('submit')"
      >
        {{ saving ? '正在保存...' : submitLabel }}
      </button>
      <button
        v-toast="{ message: '已恢复到上次保存内容。', type: 'info' }"
        class="mt-2 w-full border-2 border-primary px-4 py-3 font-headline text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-on-primary focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:border-outline disabled:text-outline"
        type="button"
        :disabled="saving || uploading || saveStatus === 'saved'"
        @click="emit('reset')"
      >
        恢复上次保存
      </button>
    </div>
  </aside>
</template>

<style scoped>
.editor-side-panel {
  position: sticky;
  top: 196px;
  height: calc(100vh - 228px);
  min-height: 32rem;
  overflow-y: auto;
}

.field-label {
  display: block;
  color: var(--color-on-surface-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.field-control {
  width: 100%;
  border: 2px solid var(--color-outline-variant);
  background: var(--color-background);
  padding: 0.75rem;
  color: var(--color-primary);
  font-family: var(--font-body);
  outline: none;
}

.field-control:hover,
.field-control:focus {
  border-color: var(--color-primary);
}

.field-control:focus {
  outline: 4px solid var(--color-primary);
  outline-offset: 2px;
}

.field-control:disabled {
  color: var(--color-outline);
}

.cover-action {
  padding: 0.75rem;
  color: var(--color-primary);
  font-family: var(--font-headline);
  font-size: 0.75rem;
  font-weight: 700;
}

.cover-action:hover,
.cover-action:focus-visible {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.cover-action:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: -4px;
}

.cover-action:disabled {
  color: var(--color-outline);
  background: transparent;
}

.tag-remove {
  display: inline-flex;
  width: 1.25rem;
  height: 1.25rem;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
}

.tag-remove:hover,
.tag-remove:focus-visible {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.tag-remove:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

@media (max-width: 1279px) {
  .editor-side-panel {
    position: static;
    height: auto;
    min-height: 0;
    overflow: visible;
  }
}
</style>
