export interface ArticleAuthor {
  name: string
  handle: string
  avatar: string
  avatarAlt: string
}

export interface BlogArticle {
  id: string
  author: ArticleAuthor
  title: string
  excerpt: string
  tags: string[]
  publishedAt: string
  readTime: string
  featured?: boolean
}

export interface ArticleCardProps {
  article: BlogArticle
}

export type ArticleCardEmits = {
  select: [articleId: string]
}

export interface TopBarProps {
  modelValue: string
  pageName?: string
  pageDescription?: string
}

export type TopBarEmits = {
  'update:modelValue': [value: string]
  'toggle-navigation': []
}

export type HomePageEmits = {
  'toggle-navigation': []
}
