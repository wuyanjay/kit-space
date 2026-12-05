import type { PostComment } from '@/services'

export interface PreviewPostPageEmits {
  'toggle-navigation': []
}

export interface PostCommentsProps {
  comments: PostComment[]
  total: number
  loading?: boolean
  submitting?: boolean
  error?: string
  resetKey?: number
  currentUserId?: string
  postAuthorId?: string
  deletingCommentId?: string
}

export interface PostCommentsEmits {
  submit: [content: string]
  reply: [payload: ReplyCommentPayload]
  'request-delete': [comment: PostComment]
  retry: []
}

export interface ReplyCommentPayload {
  content: string
  parent: string
  replyTo: string
}

export interface CommentItemProps {
  comment: PostComment
  depth?: number
  resetKey?: number
  rootCommentId?: string
  submitting?: boolean
  currentUserId?: string
  postAuthorId?: string
  deletingCommentId?: string
}

export interface CommentItemEmits {
  reply: [payload: ReplyCommentPayload]
  'request-delete': [comment: PostComment]
}
