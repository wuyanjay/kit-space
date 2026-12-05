export type PostVisibility = 'private' | 'public'

export interface PostCategory {
  _id: string
  name: string
  slug: string
}

export interface PostAuthorSummary {
  _id: string
  username: string
  nickname: string
  avatar: string
}

export interface PostSummary {
  _id: string
  title: string
  slug: string
  summary: string
  cover: string
  tags: string[]
  visibility?: PostVisibility
  viewCount: number
  likeCount: number
  commentCount: number
  readTime: number
  createdAt: string
  updatedAt: string
  author?: PostAuthorSummary
}

export interface PostDetail extends PostSummary {
  visibility: PostVisibility
  content_html: string
  content_json: string
  category: PostCategory | string | null
  publishedAt: string | null
  isLiked?: boolean
  isCollected?: boolean
  isFollowing?: boolean
}

export interface CreatePostRequest {
  title?: string
  content_html?: string
  content_json?: string
  summary?: string
  cover?: string
  tags?: string[]
  category?: string | null
  visibility?: PostVisibility
}

export type UpdatePostRequest = Partial<CreatePostRequest>

export interface PublicPostQuery {
  cursor?: string
  limit?: number
  tag?: string
  keyword?: string
  sort?: 'latest' | 'hot'
}

export interface TrendingPostQuery {
  limit?: number
  keyword?: string
}
