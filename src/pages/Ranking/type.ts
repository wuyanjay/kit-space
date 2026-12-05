export type RankingCategory = 'all' | 'literature' | 'technology' | 'life'

export interface RankingPost {
  id: string
  rank: number
  category: Exclude<RankingCategory, 'all'>
  tag: string
  title: string
  author: string
  views: string
  publishedAt?: string
  cover?: string
  coverAlt?: string
}

export interface RankingHeroProps {
  posts: RankingPost[]
}

export type RankingHeroEmits = {
  select: [postId: string]
}

export interface RankingCardProps {
  post: RankingPost
}

export type RankingCardEmits = {
  select: [postId: string]
}

export type RankingPageEmits = {
  'toggle-navigation': []
}
