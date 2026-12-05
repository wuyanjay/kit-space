import type { PublicUser } from '@/services'

export type WorkStatus = 'published' | 'draft'
export type WorkFilter = 'all' | WorkStatus
export type WorksViewMode = 'list' | 'table'
export type WorksScope = 'all' | 'favorites' | 'history'
export type WorksSortMode = 'newest' | 'oldest' | 'popular'

export interface WorkPost {
  id: string
  slug: string
  status: WorkStatus
  title: string
  excerpt: string
  cover?: string
  coverAlt?: string
  placeholderCover?: boolean
  publishedAt?: string
  lastEdited?: string
  views: number
  comments: number
  tags?: string[]
  favorite?: boolean
  createdAt: string
  updatedAt: string
}

export interface WorkCardProps {
  work: WorkPost
  isDeleting?: boolean
  isOwner?: boolean
}

export interface WorksListProps {
  works: WorkPost[]
  deletingWorkId?: string | null
  isOwner?: boolean
}

export interface WorkActivityProps {
  works: WorkPost[]
}

export interface ActivityDay {
  id: string
  label: string
  count: number
  level: 0 | 1 | 2 | 3
  isToday: boolean
}

export interface UserProfileCardProps {
  user: PublicUser | null
  loading?: boolean
  followLoading?: boolean
}

export type UserProfileCardEmits = {
  'toggle-follow': []
}

export type WorkCardEmits = {
  view: [workId: string]
  edit: [workId: string]
  delete: [workId: string]
}

export type WorksListEmits = {
  view: [workId: string]
  edit: [workId: string]
  delete: [workId: string]
}

export type WorksPageEmits = {
  'toggle-navigation': []
}
