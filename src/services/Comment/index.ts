import { http } from '../instance'

import type { ApiResponse } from '../instance'
import type {
  CreatePostCommentRequest,
  PostComment,
} from './type'

export function getPostCommentsAction(
  postId: string,
): Promise<ApiResponse<PostComment[]>> {
  return http.get<ApiResponse<PostComment[]>, ApiResponse<PostComment[]>>(
    `/posts/${postId}/comments`,
  )
}

export function createPostCommentAction(
  postId: string,
  payload: CreatePostCommentRequest,
): Promise<ApiResponse<PostComment>> {
  return http.post<
    ApiResponse<PostComment>,
    ApiResponse<PostComment>,
    CreatePostCommentRequest
  >(`/posts/${postId}/comments`, payload)
}

export function deletePostCommentAction(
  postId: string,
  commentId: string,
): Promise<ApiResponse<null>> {
  return http.delete<ApiResponse<null>, ApiResponse<null>>(
    `/posts/${postId}/comments/${commentId}`,
  )
}

export type {
  CommentAuthorSummary,
  CommentReplyTarget,
  CreatePostCommentRequest,
  PostComment,
} from './type'
