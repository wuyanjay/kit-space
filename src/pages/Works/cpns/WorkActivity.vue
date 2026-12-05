<script setup lang="ts">
import { computed, ref } from 'vue'

import type { ActivityDay, WorkActivityProps } from '../type'

const props = defineProps<WorkActivityProps>()

const activeDayId = ref<string | null>(null)

const activityDays = computed<ActivityDay[]>(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (13 - index))
    const nextDate = new Date(date)
    nextDate.setDate(date.getDate() + 1)
    const count = props.works.filter((work) => {
      const createdAt = new Date(work.createdAt)
      return createdAt >= date && createdAt < nextDate
    }).length

    const level: 0 | 1 | 2 | 3 =
      count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : 3

    return {
      id: date.toISOString(),
      label: new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
      }).format(date),
      count,
      level,
      isToday: index === 13,
    }
  })
})

const totalPosts = computed(() =>
  activityDays.value.reduce((total, day) => total + day.count, 0),
)

const activeDaysCount = computed(
  () => activityDays.value.filter((day) => day.count > 0).length,
)

const activeDay = computed(
  () =>
    activityDays.value.find((day) => day.id === activeDayId.value) ?? null,
)

const summaryBadgeText = computed(() => {
  if (activeDay.value) {
    return `${activeDay.value.label} · ${activeDay.value.count} 篇`
  }
  return `共 ${totalPosts.value} 篇`
})

function handleSelectDay(dayId: string): void {
  activeDayId.value = dayId
}

function handleClearDay(): void {
  activeDayId.value = null
}
</script>

<template>
  <div class="flex h-41 flex-col justify-between bg-surface-container p-5 sm:p-6 2xl:p-8">
    <div class="flex items-center justify-between gap-2">
      <span class="whitespace-nowrap font-mono text-xs text-on-surface-variant sm:text-sm">
        每日创作
      </span>
      <span
        class="shrink-0 border-2 border-primary bg-background px-2 py-0.5 font-mono text-xs font-bold text-primary"
        aria-live="polite"
      >
        {{ summaryBadgeText }}
      </span>
    </div>

    <div
      class="activity-bars my-auto pt-2"
      role="list"
      aria-label="最近十四天每日博客发布数量"
      @mouseleave="handleClearDay"
    >
      <button
        v-for="day in activityDays"
        :key="day.id"
        class="activity-column group"
        :class="[
          day.level > 0 ? 'activity-column--active' : 'activity-column--empty',
          { 'activity-column--today': day.isToday },
        ]"
        type="button"
        role="listitem"
        :aria-label="`${day.label}${day.isToday ? '（今日）' : ''}，创作 ${day.count} 篇`"
        @mouseenter="handleSelectDay(day.id)"
        @focus="handleSelectDay(day.id)"
        @blur="handleClearDay"
      >
        <span
          class="activity-column__fill"
          :class="`activity-column__fill--level-${day.level}`"
          aria-hidden="true"
        />
        <span
          v-if="day.count > 0"
          class="activity-column__count font-mono"
          :class="day.level === 3 ? 'text-on-primary' : 'text-primary'"
          aria-hidden="true"
        >
          {{ day.count }}
        </span>
        <span class="activity-tooltip" role="tooltip">
          {{ day.label }}{{ day.isToday ? ' 今日' : '' }} / {{ day.count }} 篇
        </span>
      </button>
    </div>

    <div class="flex items-center justify-between gap-2 pt-1 font-mono text-xs text-on-surface-variant">
      <span class="truncate">近 14 天 · 活跃 {{ activeDaysCount }} 天</span>

      <div class="flex shrink-0 items-center gap-1.5" aria-label="创作频次图例：从少到多分为 0、1、2、3 篇以上四档">
        <span>少</span>
        <span class="legend-step legend-step--0" title="0 篇" aria-hidden="true" />
        <span class="legend-step legend-step--1" title="1 篇" aria-hidden="true">
          <span class="legend-step__bar" />
        </span>
        <span class="legend-step legend-step--2" title="2 篇" aria-hidden="true">
          <span class="legend-step__bar" />
        </span>
        <span class="legend-step legend-step--3" title="3 篇及以上" aria-hidden="true">
          <span class="legend-step__bar" />
        </span>
        <span>多</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.activity-bars {
  display: grid;
  grid-template-columns: repeat(14, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
}

.activity-column {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  width: 100%;
  height: 50px;
  padding: 0;
  background: var(--color-background);
  cursor: pointer;
}

.activity-column--empty {
  border: 2px solid var(--color-outline-variant);
}

.activity-column--active {
  border: 2px solid var(--color-primary);
}

.activity-column--today {
  border-color: var(--color-primary);
}

.activity-column:hover,
.activity-column:focus-visible {
  border-color: var(--color-primary);
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
  z-index: 10;
}

.activity-column__fill {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  background: var(--color-primary);
  transition: height 140ms ease-out;
}

.activity-column__fill--level-0 {
  height: 0;
}

.activity-column__fill--level-1 {
  height: 36%;
}

.activity-column__fill--level-2 {
  height: 68%;
}

.activity-column__fill--level-3 {
  height: 100%;
}

.activity-column__count {
  position: relative;
  z-index: 2;
  margin-top: 2px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}

.activity-tooltip {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  z-index: 30;
  display: none;
  width: max-content;
  border: 2px solid var(--color-primary);
  padding: 6px 8px;
  background: var(--color-background);
  color: var(--color-primary);
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  line-height: 1.2;
  transform: translateX(-50%);
  pointer-events: none;
}

.activity-column:hover .activity-tooltip,
.activity-column:focus-visible .activity-tooltip {
  display: block;
}

.legend-step {
  position: relative;
  display: inline-block;
  width: 10px;
  height: 14px;
  background: var(--color-background);
}

.legend-step--0 {
  border: 1px solid var(--color-outline-variant);
}

.legend-step--1,
.legend-step--2,
.legend-step--3 {
  border: 1px solid var(--color-primary);
}

.legend-step__bar {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  background: var(--color-primary);
}

.legend-step--1 .legend-step__bar {
  height: 36%;
}

.legend-step--2 .legend-step__bar {
  height: 68%;
}

.legend-step--3 .legend-step__bar {
  height: 100%;
}

@media (prefers-reduced-motion: reduce) {
  .activity-column__fill {
    transition: none;
  }
}
</style>
