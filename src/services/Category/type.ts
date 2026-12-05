export interface CategoryItem {
  _id: string
  name: string
  slug: string
  description: string
  parent: string | null
  order: number
  postCount: number
  children: CategoryItem[]
}
