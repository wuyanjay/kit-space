import { http } from '../instance'

import type { ApiResponse } from '../instance'

import type {
  CreatePostRequest,
  PostDetail,
  PostSummary,
  PublicPostQuery,
  TrendingPostQuery,
  UpdatePostRequest,
} from './type'

export function getPublicPostsAction(
  params: PublicPostQuery = {},
): Promise<ApiResponse<PostSummary[]>> {
  return http.get<
    ApiResponse<PostSummary[]>,
    ApiResponse<PostSummary[]>
  >('/posts', { params })
}

export function getTrendingPostsAction(
  params: TrendingPostQuery = {},
): Promise<ApiResponse<PostSummary[]>> {
  return http.get<
    ApiResponse<PostSummary[]>,
    ApiResponse<PostSummary[]>
  >('/posts/trending', { params })
}

export function createPostAction(
  payload: CreatePostRequest = {},
): Promise<ApiResponse<PostDetail>> {
  return http.post<
    ApiResponse<PostDetail>,
    ApiResponse<PostDetail>,
    CreatePostRequest
  >('/posts', payload)
}

export function getPostDetailAction(
  postId: string,
): Promise<ApiResponse<PostDetail>> {
  return http.get<ApiResponse<PostDetail>, ApiResponse<PostDetail>>(
    `/posts/${postId}`,
  )
}

export function updatePostAction(
  postId: string,
  payload: UpdatePostRequest,
): Promise<ApiResponse<PostDetail>> {
  return http.patch<
    ApiResponse<PostDetail>,
    ApiResponse<PostDetail>,
    UpdatePostRequest
  >(`/posts/${postId}`, payload)
}

export function deletePostAction(postId: string): Promise<ApiResponse<null>> {
  return http.delete<ApiResponse<null>, ApiResponse<null>>(`/posts/${postId}`)
}

export function likePostAction(postId: string): Promise<ApiResponse<null>> {
  return http.post<ApiResponse<null>, ApiResponse<null>>(
    `/posts/${postId}/like`,
  )
}

export function unlikePostAction(postId: string): Promise<ApiResponse<null>> {
  return http.delete<ApiResponse<null>, ApiResponse<null>>(
    `/posts/${postId}/like`,
  )
}

export type {
  CreatePostRequest,
  PostAuthorSummary,
  PostCategory,
  PostDetail,
  PostSummary,
  PostVisibility,
  PublicPostQuery,
  TrendingPostQuery,
  UpdatePostRequest,
} from './type'
