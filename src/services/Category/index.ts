import { http } from '../instance'

import type { ApiResponse } from '../instance'
import type { CategoryItem } from './type'

export function getCategoryTreeAction(): Promise<ApiResponse<CategoryItem[]>> {
  return http.get<ApiResponse<CategoryItem[]>, ApiResponse<CategoryItem[]>>(
    '/categories/tree',
  )
}

export type { CategoryItem } from './type'
