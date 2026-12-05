import { ref } from 'vue'
import { defineStore } from 'pinia'

import {
  ApiError,
  deletePostAction as deletePostRequestAction,
  followUserAction as followUserRequestAction,
  getCurrentUserPostsAction as getCurrentUserPostsRequestAction,
  getUserAction as getUserRequestAction,
  getUserPostsAction as getUserPostsRequestAction,
  unfollowUserAction as unfollowUserRequestAction,
} from '@/services'

import type { PostSummary, PublicUser } from '@/services'

export type WorksPostRecord = PostSummary

function getWorksErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback
  }

  if (error.details?.length) {
    return error.details.join('；')
  }

  return error.message || fallback
}

export const useWorksStore = defineStore('works', () => {
  const posts = ref<PostSummary[]>([])
  const spaceUser = ref<PublicUser | null>(null)
  const total = ref(0)
  const isLoading = ref(false)
  const deletingPostId = ref<string | null>(null)
  const followingUserId = ref<string | null>(null)
  const worksError = ref<string | null>(null)

  let activeLoadId = 0

  function clearWorksErrorAction(): void {
    worksError.value = null
  }

  async function fetchCurrentUserPostsAction(): Promise<void> {
    const loadId = ++activeLoadId
    isLoading.value = true
    posts.value = []
    spaceUser.value = null
    total.value = 0
    clearWorksErrorAction()

    try {
      const pageSize = 50
      const loadedPosts: PostSummary[] = []
      let page = 1
      let expectedTotal = 0

      do {
        const response = await getCurrentUserPostsRequestAction({
          page,
          limit: pageSize,
        })
        loadedPosts.push(...response.data)
        expectedTotal = response.meta?.total ?? loadedPosts.length

        if (!response.data.length) {
          break
        }

        page += 1
      } while (loadedPosts.length < expectedTotal)

      if (loadId === activeLoadId) {
        posts.value = loadedPosts
        total.value = expectedTotal
      }
    } catch (error: unknown) {
      if (loadId === activeLoadId) {
        worksError.value = getWorksErrorMessage(
          error,
          '博客数据加载失败，请稍后重试。',
        )
      }
      throw error
    } finally {
      if (loadId === activeLoadId) {
        isLoading.value = false
      }
    }
  }

  async function fetchUserSpaceAction(userId: string): Promise<void> {
    const loadId = ++activeLoadId
    isLoading.value = true
    posts.value = []
    spaceUser.value = null
    total.value = 0
    clearWorksErrorAction()

    try {
      const postsRequest = async (): Promise<PostSummary[]> => {
        const loadedPosts: PostSummary[] = []
        const visitedCursors = new Set<string>()
        let cursor: string | undefined

        do {
          const response = await getUserPostsRequestAction(userId, {
            cursor,
            limit: 50,
          })
          loadedPosts.push(...response.data)

          const nextCursor = response.meta?.nextCursor ?? undefined
          if (!nextCursor || visitedCursors.has(nextCursor)) {
            cursor = undefined
          } else {
            visitedCursors.add(nextCursor)
            cursor = nextCursor
          }
        } while (cursor)

        return loadedPosts
      }

      const [profileResponse, loadedPosts] = await Promise.all([
        getUserRequestAction(userId),
        postsRequest(),
      ])

      if (loadId === activeLoadId) {
        spaceUser.value = profileResponse.data
        posts.value = loadedPosts
        total.value = loadedPosts.length
      }
    } catch (error: unknown) {
      if (loadId === activeLoadId) {
        worksError.value = getWorksErrorMessage(
          error,
          '用户空间加载失败，请确认用户存在后重试。',
        )
      }
      throw error
    } finally {
      if (loadId === activeLoadId) {
        isLoading.value = false
      }
    }
  }

  async function toggleFollowUserAction(): Promise<boolean> {
    const user = spaceUser.value
    if (!user || followingUserId.value) {
      return Boolean(user?.isFollowing)
    }

    followingUserId.value = user._id
    clearWorksErrorAction()

    try {
      const nextFollowing = !user.isFollowing
      if (nextFollowing) {
        await followUserRequestAction(user._id)
      } else {
        await unfollowUserRequestAction(user._id)
      }

      if (spaceUser.value?._id === user._id) {
        spaceUser.value = {
          ...spaceUser.value,
          isFollowing: nextFollowing,
          followersCount: Math.max(
            0,
            spaceUser.value.followersCount + (nextFollowing ? 1 : -1),
          ),
        }
      }

      return nextFollowing
    } catch (error: unknown) {
      worksError.value = getWorksErrorMessage(
        error,
        user.isFollowing
          ? '取消关注失败，请稍后重试。'
          : '关注失败，请稍后重试。',
      )
      throw error
    } finally {
      followingUserId.value = null
    }
  }

  async function deletePostAction(postId: string): Promise<void> {
    deletingPostId.value = postId
    clearWorksErrorAction()

    try {
      await deletePostRequestAction(postId)
      posts.value = posts.value.filter((post) => post._id !== postId)
      total.value = Math.max(0, total.value - 1)
    } catch (error: unknown) {
      worksError.value = getWorksErrorMessage(
        error,
        '博客删除失败，请稍后重试。',
      )
      throw error
    } finally {
      deletingPostId.value = null
    }
  }

  return {
    posts,
    spaceUser,
    total,
    isLoading,
    deletingPostId,
    followingUserId,
    worksError,
    clearWorksErrorAction,
    fetchCurrentUserPostsAction,
    fetchUserSpaceAction,
    toggleFollowUserAction,
    deletePostAction,
  }
})
