import { http } from '../instance'

import type { ApiResponse } from '../instance'
import type { PostSummary } from '../Post'
import type {
  CurrentUser,
  CurrentUserPostsRequest,
  PublicUser,
  UpdateCurrentUserRequest,
  UserPostsRequest,
} from './type'

export function getCurrentUserAction(): Promise<ApiResponse<CurrentUser>> {
  return http.get<ApiResponse<CurrentUser>, ApiResponse<CurrentUser>>(
    '/users/me',
  )
}

export function updateCurrentUserAction(
  payload: UpdateCurrentUserRequest,
): Promise<ApiResponse<CurrentUser>> {
  return http.patch<
    ApiResponse<CurrentUser>,
    ApiResponse<CurrentUser>,
    UpdateCurrentUserRequest
  >('/users/me', payload)
}

export function getCurrentUserPostsAction(
  params: CurrentUserPostsRequest = {},
): Promise<ApiResponse<PostSummary[]>> {
  return http.get<ApiResponse<PostSummary[]>, ApiResponse<PostSummary[]>>(
    '/users/me/posts',
    { params },
  )
}

export function getUserAction(
  userId: string,
): Promise<ApiResponse<PublicUser>> {
  return http.get<ApiResponse<PublicUser>, ApiResponse<PublicUser>>(
    `/users/${userId}`,
  )
}

export function getUserPostsAction(
  userId: string,
  params: UserPostsRequest = {},
): Promise<ApiResponse<PostSummary[]>> {
  return http.get<ApiResponse<PostSummary[]>, ApiResponse<PostSummary[]>>(
    `/users/${userId}/posts`,
    { params },
  )
}

export function followUserAction(userId: string): Promise<ApiResponse<null>> {
  return http.post<ApiResponse<null>, ApiResponse<null>>(
    `/users/${userId}/follow`,
  )
}

export function unfollowUserAction(userId: string): Promise<ApiResponse<null>> {
  return http.delete<ApiResponse<null>, ApiResponse<null>>(
    `/users/${userId}/follow`,
  )
}

export type {
  CurrentUser,
  CurrentUserPostsRequest,
  PublicUser,
  UpdateCurrentUserRequest,
  UserPostsRequest,
} from './type'
