export type MessageCategory = 'system' | 'private' | 'comments'
export type MessageTimeFilter = 'all' | 'three-days' | 'week'
export type MessageReadFilter = 'all' | 'unread' | 'read'

export interface MessageCategoryOption {
  id: MessageCategory
  label: string
}

export interface MessageFilterOption<TValue extends string> {
  id: TValue
  label: string
}

export interface MessageAction {
  id: string
  label: string
  primary?: boolean
}

export interface MessageRecord {
  id: string
  category: MessageCategory
  code: string
  title: string
  content: string
  createdAt: string
  daysAgo: number
  unread: boolean
  actions: MessageAction[]
  targetPostId?: string
  senderId?: string
}

export interface MessageItemProps {
  message: MessageRecord
}

export interface MessageFiltersProps {
  category: MessageCategory
  timeFilter: MessageTimeFilter
  readFilter: MessageReadFilter
  unreadCount: number
}

export type MessageItemEmits = {
  action: [messageId: string, actionId: string]
  'mark-read': [messageId: string]
}

export type MessageFiltersEmits = {
  'update:category': [value: MessageCategory]
  'update:timeFilter': [value: MessageTimeFilter]
  'update:readFilter': [value: MessageReadFilter]
  'mark-all-read': []
}

export type MessagesPageEmits = {
  'toggle-navigation': []
  'register-scroll-target': [target: HTMLElement | null]
}
