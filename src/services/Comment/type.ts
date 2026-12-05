export interface CommentAuthorSummary {
  _id: string
  username: string
  nickname: string
  avatar: string
}

export interface CommentReplyTarget {
  _id: string
  username: string
  nickname: string
}

export interface PostComment {
  _id: string
  author: CommentAuthorSummary
  content: string
  likeCount: number
  isDeleted: boolean
  isLiked?: boolean
  createdAt: string
  updatedAt?: string
  parent?: string | null
  replyTo?: CommentReplyTarget | null
  replies: PostComment[]
}

export interface CreatePostCommentRequest {
  content: string
  parent?: string
  replyTo?: string
}
