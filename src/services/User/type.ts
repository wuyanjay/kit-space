import type { AuthUser } from '../Auth'
import type { PostVisibility } from '../Post'

export type CurrentUser = AuthUser

export interface UpdateCurrentUserRequest {
  nickname?: string
  avatar?: string
  bio?: string
}

export interface CurrentUserPostsRequest {
  visibility?: PostVisibility
  page?: number
  limit?: number
}

export interface PublicUser {
  _id: string
  username: string
  nickname: string
  avatar: string
  bio: string
  followersCount: number
  followingCount: number
  postsCount: number
  totalLikes: number
  isFollowing?: boolean
}

export interface UserPostsRequest {
  cursor?: string
  limit?: number
}
