export type NotificationCategoryType = 'system' | 'private' | 'comments'

export interface NotificationActionItem {
  id: string
  label: string
  primary?: boolean
}

export interface NotificationSender {
  _id: string
  username: string
  nickname: string
  avatar: string
}

export interface NotificationItem {
  _id: string
  receiver: string
  sender?: NotificationSender | null
  type: 'like' | 'comment' | 'follow' | 'reply' | 'system'
  category: NotificationCategoryType
  code: string
  title: string
  content: string
  actions: NotificationActionItem[]
  target?: string | null
  targetType?: 'post' | 'comment' | null
  isRead: boolean
  createdAt: string
  updatedAt: string
}

export interface NotificationQuery {
  page?: number
  limit?: number
  category?: NotificationCategoryType
  timeFilter?: 'all' | 'three-days' | 'week'
  readFilter?: 'all' | 'unread' | 'read'
  keyword?: string
}

export interface NotificationListData {
  notifications: NotificationItem[]
  total: number
  unreadCount: number
  page: number
  limit: number
}

export interface NotificationMutationData {
  notification?: NotificationItem | null
  unreadCount: number
}

export interface UnreadCountData {
  count: number
}
