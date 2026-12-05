<script setup lang="ts">
import type {
  WorkStatus,
  WorksListEmits,
  WorksListProps,
} from '../type'

const props = withDefaults(defineProps<WorksListProps>(), {
  deletingWorkId: null,
  isOwner: true,
})
const emit = defineEmits<WorksListEmits>()

const statusLabels: Record<WorkStatus, string> = {
  published: '已发布',
  draft: '草稿',
}

const statusClasses: Record<WorkStatus, string> = {
  published:
    'border-primary bg-primary text-on-primary group-hover:border-background group-hover:bg-background group-hover:text-primary group-focus-within:border-background group-focus-within:bg-background group-focus-within:text-primary group-active:border-background group-active:bg-background group-active:text-primary',
  draft: 'border-current',
}

function formatCount(count: number): string {
  return new Intl.NumberFormat('zh-CN', {
    notation: count >= 1000 ? 'compact' : 'standard',
    maximumFractionDigits: 1,
  }).format(count)
}

function handleView(workId: string): void {
  emit('view', workId)
}

function handleEdit(workId: string): void {
  emit('edit', workId)
}

function handleDelete(workId: string): void {
  if (props.deletingWorkId === workId) {
    return
  }

  emit('delete', workId)
}
</script>

<template>
  <section class="border-b-4 border-primary bg-background" aria-label="作品列表">
    <!-- 小尺寸与移动端：自适应紧凑列表视图，避免横向滚动与按钮被裁切 -->
    <div class="divide-y-2 divide-primary lg:hidden">
      <article
        v-for="work in props.works"
        :key="work.id"
        class="group p-4 text-primary transition-colors hover:bg-primary hover:text-on-primary focus-within:bg-primary focus-within:text-on-primary sm:p-6"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span
            :class="[
              'inline-flex whitespace-nowrap border-2 px-2 py-0.5 font-headline text-xs font-bold tracking-tight transition-colors',
              statusClasses[work.status],
            ]"
          >
            {{ statusLabels[work.status] }}
          </span>
          <span class="font-mono text-xs opacity-80">
            {{ work.publishedAt ?? work.lastEdited }}
          </span>
        </div>

        <h3 class="mt-3 font-headline text-lg font-bold leading-snug sm:text-xl">
          {{ work.title }}
        </h3>
        <p class="mt-1.5 line-clamp-2 font-body text-sm opacity-80">
          {{ work.excerpt }}
        </p>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-outline-variant pt-3 group-hover:border-background/30">
          <div class="flex items-center gap-4 font-mono text-xs opacity-80">
            <span>阅读 {{ formatCount(work.views) }}</span>
            <span>评论 {{ formatCount(work.comments) }}</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current"
              type="button"
              :aria-label="`查看《${work.title}》`"
              @click="handleView(work.id)"
            >
              查看
            </button>
            <button
              v-if="props.isOwner"
              class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current"
              type="button"
              :aria-label="`编辑《${work.title}》`"
              @click="handleEdit(work.id)"
            >
              编辑
            </button>
            <button
              v-if="props.isOwner"
              class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:border-error hover:bg-error hover:text-on-error focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:border-outline disabled:text-outline"
              type="button"
              :disabled="props.deletingWorkId === work.id"
              :aria-label="`删除《${work.title}》`"
              @click="handleDelete(work.id)"
            >
              {{ props.deletingWorkId === work.id ? '删除中' : '删除' }}
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- 桌面端表格视图：自适应列宽分配，彻底解决标题挤压成窄列和右侧操作列截断问题 -->
    <div class="hidden overflow-x-auto lg:block">
      <table class="w-full table-fixed border-collapse text-left">
        <colgroup>
          <col class="w-32 xl:w-36" />
          <col />
          <col class="w-32 xl:w-36" />
          <col class="w-24 xl:w-28" />
          <col class="w-24 xl:w-28" />
          <col :class="props.isOwner ? 'w-48 xl:w-52' : 'w-24 xl:w-28'" />
        </colgroup>
        <thead class="border-b-4 border-primary font-mono text-xs text-on-surface-variant">
          <tr>
            <th class="whitespace-nowrap px-4 py-5 font-medium xl:px-6 xl:py-6">状态</th>
            <th class="whitespace-nowrap px-4 py-5 font-medium xl:px-6 xl:py-6">作品</th>
            <th class="whitespace-nowrap px-4 py-5 font-medium xl:px-6 xl:py-6">日期</th>
            <th class="whitespace-nowrap px-3 py-5 text-right font-medium xl:px-5 xl:py-6">阅读</th>
            <th class="whitespace-nowrap px-3 py-5 text-right font-medium xl:px-5 xl:py-6">评论</th>
            <th class="whitespace-nowrap px-4 py-5 text-right font-medium xl:px-6 xl:py-6">操作</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="work in props.works"
            :key="work.id"
            class="group border-b-2 border-primary text-primary transition-colors last:border-b-0 hover:bg-primary hover:text-on-primary focus-within:bg-primary focus-within:text-on-primary active:bg-primary active:text-on-primary"
          >
            <td class="px-4 py-5 align-middle xl:px-6 xl:py-6">
              <span
                :class="[
                  'inline-flex whitespace-nowrap border-2 px-2.5 py-1 font-headline text-xs font-bold tracking-tight transition-colors',
                  statusClasses[work.status],
                ]"
              >
                {{ statusLabels[work.status] }}
              </span>
            </td>
            <td class="min-w-0 px-4 py-5 align-middle xl:px-6 xl:py-6">
              <strong class="block truncate font-headline text-lg font-bold xl:text-xl" :title="work.title">
                {{ work.title }}
              </strong>
              <p class="mt-1.5 line-clamp-1 font-body text-sm opacity-80">
                {{ work.excerpt }}
              </p>
            </td>
            <td class="whitespace-nowrap px-4 py-5 align-middle font-mono text-xs opacity-80 xl:px-6 xl:py-6">
              {{ work.publishedAt ?? work.lastEdited }}
            </td>
            <td class="whitespace-nowrap px-3 py-5 text-right align-middle font-mono text-sm xl:px-5 xl:py-6">
              {{ formatCount(work.views) }}
            </td>
            <td class="whitespace-nowrap px-3 py-5 text-right align-middle font-mono text-sm xl:px-5 xl:py-6">
              {{ formatCount(work.comments) }}
            </td>
            <td class="px-4 py-5 align-middle xl:px-6 xl:py-6">
              <div class="flex flex-nowrap justify-end gap-2">
                <button
                  class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current"
                  type="button"
                  :aria-label="`查看《${work.title}》`"
                  @click="handleView(work.id)"
                >
                  查看
                </button>
                <button
                  v-if="props.isOwner"
                  class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:bg-background hover:text-primary focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-current"
                  type="button"
                  :aria-label="`编辑《${work.title}》`"
                  @click="handleEdit(work.id)"
                >
                  编辑
                </button>
                <button
                  v-if="props.isOwner"
                  class="shrink-0 whitespace-nowrap border-2 border-current px-3 py-1.5 font-headline text-xs font-bold transition-colors hover:border-error hover:bg-error hover:text-on-error focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-error disabled:cursor-not-allowed disabled:border-outline disabled:text-outline"
                  type="button"
                  :disabled="props.deletingWorkId === work.id"
                  :aria-label="`删除《${work.title}》`"
                  @click="handleDelete(work.id)"
                >
                  {{ props.deletingWorkId === work.id ? '删除中' : '删除' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
</style>
