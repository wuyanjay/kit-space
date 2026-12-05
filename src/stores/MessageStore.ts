import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  ApiError,
  deleteNotificationAction as deleteNotificationRequestAction,
  getNotificationsAction as getNotificationsRequestAction,
  getUnreadNotificationCountAction as getUnreadNotificationCountRequestAction,
  markAllNotificationsReadAction as markAllNotificationsReadRequestAction,
  markNotificationReadAction as markNotificationReadRequestAction,
} from '@/services'

import type {
  NotificationCategoryType,
  NotificationItem,
  NotificationQuery,
} from '@/services'

import type { MessageRecord } from '@/pages/Messages/type'

function formatNotificationDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${y}.${m}.${d} ${hh}:${mm}`
}

function calculateDaysAgo(iso: string): number {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return 0
  }
  const diffMs = Math.max(0, Date.now() - date.getTime())
  return Math.floor(diffMs / (24 * 3600 * 1000))
}

function mapNotificationToMessageRecord(item: NotificationItem): MessageRecord {
  return {
    id: item._id,
    category: item.category || 'system',
    code: item.code || 'SYSTEM',
    title: item.title || '系统消息',
    content: item.content || '',
    createdAt: formatNotificationDate(item.createdAt),
    daysAgo: calculateDaysAgo(item.createdAt),
    unread: !item.isRead,
    targetPostId:
      item.targetType === 'post' && item.target ? item.target : undefined,
    senderId: item.sender?._id || undefined,
    actions: item.actions?.length
      ? item.actions.map((action) => ({
          id: action.id,
          label: action.label,
          primary: action.primary,
        }))
      : [{ id: 'read', label: '确认已读', primary: true }],
  }
}

export const useMessageStore = defineStore('message', () => {
  const messages = ref<MessageRecord[]>([])
  const unreadCount = ref(0)
  const isLoading = ref(false)
  const messageError = ref<string | null>(null)

  async function fetchMessagesAction(
    query: NotificationQuery = {},
  ): Promise<MessageRecord[]> {
    isLoading.value = true
    messageError.value = null
    try {
      const response = await getNotificationsRequestAction({
        limit: 50,
        ...query,
      })
      const rawNotifications = Array.isArray(response?.data?.notifications)
        ? response.data.notifications
        : []
      const mapped = rawNotifications.map(mapNotificationToMessageRecord)
      messages.value = mapped
      unreadCount.value = response?.data?.unreadCount ?? 0
      return mapped
    } catch (error: unknown) {
      messageError.value =
        error instanceof ApiError
          ? error.message
          : '消息列表加载失败，请稍后重试。'
      if (!Array.isArray(messages.value)) {
        messages.value = []
      }
      return messages.value
    } finally {
      isLoading.value = false
    }
  }

  async function markMessageReadAction(messageId: string): Promise<void> {
    const target = messages.value.find((item) => item.id === messageId)
    if (target) {
      target.unread = false
    }
    try {
      const response = await markNotificationReadRequestAction(messageId)
      unreadCount.value = response.data.unreadCount
    } catch {
      unreadCount.value = messages.value.filter((item) => item.unread).length
    }
  }

  async function markAllMessagesReadAction(
    category?: NotificationCategoryType,
  ): Promise<void> {
    messages.value.forEach((item) => {
      if (!category || item.category === category) {
        item.unread = false
      }
    })
    try {
      const response = await markAllNotificationsReadRequestAction(category)
      unreadCount.value = response.data.unreadCount
    } catch {
      unreadCount.value = messages.value.filter((item) => item.unread).length
    }
  }

  async function deleteMessageAction(messageId: string): Promise<void> {
    messages.value = messages.value.filter((item) => item.id !== messageId)
    try {
      const response = await deleteNotificationRequestAction(messageId)
      unreadCount.value = response.data.unreadCount
    } catch {
      unreadCount.value = messages.value.filter((item) => item.unread).length
    }
  }

  async function fetchUnreadCountAction(): Promise<number> {
    try {
      const response = await getUnreadNotificationCountRequestAction()
      unreadCount.value = response.data.count
      return response.data.count
    } catch {
      return unreadCount.value
    }
  }

  return {
    messages,
    unreadCount,
    isLoading,
    messageError,
    fetchMessagesAction,
    markMessageReadAction,
    markAllMessagesReadAction,
    deleteMessageAction,
    fetchUnreadCountAction,
  }
})
