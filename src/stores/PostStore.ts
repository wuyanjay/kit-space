import type { JSONContent } from '@tiptap/core'
import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  ApiError,
  createPostCommentAction as createPostCommentRequestAction,
  createPostAction as createPostRequestAction,
  deletePostCommentAction as deletePostCommentRequestAction,
  followUserAction as followUserRequestAction,
  getCategoryTreeAction as getCategoryTreeRequestAction,
  getPostDetailAction as getPostDetailRequestAction,
  getPostCommentsAction as getPostCommentsRequestAction,
  getPublicPostsAction as getPublicPostsRequestAction,
  getTrendingPostsAction as getTrendingPostsRequestAction,
  likePostAction as likePostRequestAction,
  unlikePostAction as unlikePostRequestAction,
  unfollowUserAction as unfollowUserRequestAction,
  updatePostAction as updatePostRequestAction,
  uploadImageAction as uploadImageRequestAction,
} from '@/services'

import type {
  CategoryItem,
  CreatePostCommentRequest,
  CreatePostRequest,
  PostComment,
  PostDetail,
  PostSummary,
  PostVisibility,
  PublicPostQuery,
  TrendingPostQuery,
  UpdatePostRequest,
} from '@/services'

export type {
  PostComment,
  PostDetail,
  PostSummary,
  PublicPostQuery,
  TrendingPostQuery,
  UpdatePostRequest,
} from '@/services'

export interface PostEditorSnapshot {
  title: string
  summary: string
  visibility: PostVisibility
  categoryId: string
  tags: string[]
  cover: string
  contentHtml: string
  contentJson: JSONContent | null
}

export interface PostPreviewImageAsset {
  id: string
  file: File
}

export interface PostPreviewAssets {
  coverFile: File | null
  inlineImages: PostPreviewImageAsset[]
}

function getPostErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) {
    return fallback
  }

  if (error.details?.length) {
    return error.details.join('；')
  }

  return error.message || fallback
}

function appendCommentReply(
  source: PostComment[],
  parentId: string,
  reply: PostComment,
): PostComment[] {
  return source.map((comment) => {
    if (comment._id === parentId) {
      return {
        ...comment,
        replies: [...comment.replies, reply],
      }
    }

    if (!comment.replies.length) return comment
    return {
      ...comment,
      replies: appendCommentReply(comment.replies, parentId, reply),
    }
  })
}

function markCommentDeleted(
  source: PostComment[],
  commentId: string,
): PostComment[] {
  return source.map((comment) => {
    if (comment._id === commentId) {
      return {
        ...comment,
        content: '该评论已被删除',
        isDeleted: true,
      }
    }

    if (!comment.replies.length) return comment
    return {
      ...comment,
      replies: markCommentDeleted(comment.replies, commentId),
    }
  })
}

export const usePostStore = defineStore('post', () => {
  const currentPost = ref<PostDetail | null>(null)
  const homePosts = ref<PostSummary[]>([])
  const rankingPosts = ref<PostSummary[]>([])
  const categoryTree = ref<CategoryItem[]>([])
  const comments = ref<PostComment[]>([])
  const previewDrafts = ref<Record<string, PostEditorSnapshot>>({})
  const previewAssets = ref<Record<string, PostPreviewAssets>>({})
  const isLoading = ref(false)
  const homeLoading = ref(false)
  const rankingLoading = ref(false)
  const isSaving = ref(false)
  const isUploading = ref(false)
  const uploadProgress = ref<number | null>(null)
  const categoriesLoading = ref(false)
  const commentsLoading = ref(false)
  const commentSubmitting = ref(false)
  const commentDeletingId = ref('')
  const followingAuthorId = ref('')
  const likingPost = ref(false)
  const postError = ref<string | null>(null)
  const categoriesError = ref<string | null>(null)
  const engagementError = ref<string | null>(null)

  function clearPostErrorAction(): void {
    postError.value = null
  }

  function clearEngagementErrorAction(): void {
    engagementError.value = null
  }

  async function fetchHomePostsAction(
    query: PublicPostQuery = {},
  ): Promise<PostSummary[]> {
    homeLoading.value = true
    try {
      let response
      try {
        response = await getPublicPostsRequestAction({
          limit: 24,
          ...query,
        })
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 600))
        response = await getPublicPostsRequestAction({
          limit: 24,
          ...query,
        })
      }
      const list = Array.isArray(response?.data) ? response.data : []
      homePosts.value = list
      return list
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '首页文章加载失败，请稍后重试。')
      if (!Array.isArray(homePosts.value)) {
        homePosts.value = []
      }
      return homePosts.value
    } finally {
      homeLoading.value = false
    }
  }

  async function fetchRankingPostsAction(
    query: TrendingPostQuery = {},
  ): Promise<PostSummary[]> {
    rankingLoading.value = true
    try {
      let response
      try {
        response = await getTrendingPostsRequestAction({
          limit: 15,
          ...query,
        })
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 600))
        response = await getTrendingPostsRequestAction({
          limit: 15,
          ...query,
        })
      }
      const list = Array.isArray(response?.data) ? response.data : []
      rankingPosts.value = list
      return list
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '榜单加载失败，请稍后重试。')
      if (!Array.isArray(rankingPosts.value)) {
        rankingPosts.value = []
      }
      return rankingPosts.value
    } finally {
      rankingLoading.value = false
    }
  }

  async function createPostAction(
    payload: CreatePostRequest = {},
  ): Promise<PostDetail> {
    isLoading.value = true
    clearPostErrorAction()

    try {
      const response = await createPostRequestAction(payload)
      currentPost.value = response.data
      return response.data
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '创建博客失败，请稍后重试。')
      throw error
    } finally {
      isLoading.value = false
    }
  }

  async function fetchPostDetailAction(postId: string): Promise<PostDetail> {
    isLoading.value = true
    clearPostErrorAction()

    try {
      const response = await getPostDetailRequestAction(postId)
      currentPost.value = response.data
      return response.data
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '博客加载失败，请稍后重试。')
      throw error
    } finally {
      isLoading.value = false
    }
  }

  async function updatePostAction(
    postId: string,
    payload: UpdatePostRequest,
  ): Promise<PostDetail> {
    isSaving.value = true
    clearPostErrorAction()

    try {
      const response = await updatePostRequestAction(postId, payload)
      currentPost.value = response.data
      return response.data
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '博客保存失败，请稍后重试。')
      throw error
    } finally {
      isSaving.value = false
    }
  }

  async function uploadPostImageAction(file: File): Promise<string> {
    isUploading.value = true
    uploadProgress.value = 0
    clearPostErrorAction()

    try {
      const response = await uploadImageRequestAction(file, {
        type: 'post',
        onProgress: (percent) => {
          uploadProgress.value = percent
        },
      })
      return response.data.url
    } catch (error: unknown) {
      postError.value = getPostErrorMessage(error, '图片上传失败，请稍后重试。')
      throw error
    } finally {
      isUploading.value = false
      uploadProgress.value = null
    }
  }

  async function fetchCategoryTreeAction(): Promise<CategoryItem[]> {
    categoriesLoading.value = true
    categoriesError.value = null

    try {
      const response = await getCategoryTreeRequestAction()
      categoryTree.value = response.data
      return response.data
    } catch (error: unknown) {
      categoriesError.value = getPostErrorMessage(
        error,
        '分类加载失败，请稍后重试。',
      )
      throw error
    } finally {
      categoriesLoading.value = false
    }
  }

  async function fetchPostCommentsAction(postId: string): Promise<PostComment[]> {
    commentsLoading.value = true
    clearEngagementErrorAction()

    try {
      const response = await getPostCommentsRequestAction(postId)
      comments.value = response.data
      return response.data
    } catch (error: unknown) {
      engagementError.value = getPostErrorMessage(
        error,
        '评论加载失败，请稍后重试。',
      )
      throw error
    } finally {
      commentsLoading.value = false
    }
  }

  async function createPostCommentAction(
    postId: string,
    payload: CreatePostCommentRequest,
  ): Promise<PostComment> {
    commentSubmitting.value = true
    clearEngagementErrorAction()

    try {
      const response = await createPostCommentRequestAction(postId, payload)
      const createdComment: PostComment = {
        ...response.data,
        replies: response.data.replies ?? [],
      }
      comments.value = payload.parent
        ? appendCommentReply(comments.value, payload.parent, createdComment)
        : [...comments.value, createdComment]

      if (currentPost.value?._id === postId) {
        currentPost.value = {
          ...currentPost.value,
          commentCount: currentPost.value.commentCount + 1,
        }
      }
      return createdComment
    } catch (error: unknown) {
      engagementError.value = getPostErrorMessage(
        error,
        '评论发送失败，请稍后重试。',
      )
      throw error
    } finally {
      commentSubmitting.value = false
    }
  }

  async function deletePostCommentAction(
    postId: string,
    commentId: string,
  ): Promise<void> {
    if (commentDeletingId.value) return

    commentDeletingId.value = commentId
    clearEngagementErrorAction()

    try {
      await deletePostCommentRequestAction(postId, commentId)
      comments.value = markCommentDeleted(comments.value, commentId)

      if (currentPost.value?._id === postId) {
        currentPost.value = {
          ...currentPost.value,
          commentCount: Math.max(0, currentPost.value.commentCount - 1),
        }
      }
    } catch (error: unknown) {
      engagementError.value = getPostErrorMessage(
        error,
        '评论删除失败，请稍后重试。',
      )
      throw error
    } finally {
      commentDeletingId.value = ''
    }
  }

  async function togglePostLikeAction(
    postId: string,
    currentlyLiked: boolean,
  ): Promise<boolean> {
    if (likingPost.value) return currentlyLiked

    likingPost.value = true
    clearEngagementErrorAction()

    try {
      if (currentlyLiked) {
        await unlikePostRequestAction(postId)
      } else {
        await likePostRequestAction(postId)
      }

      const nextLiked = !currentlyLiked
      if (currentPost.value?._id === postId) {
        currentPost.value = {
          ...currentPost.value,
          isLiked: nextLiked,
          likeCount: Math.max(
            0,
            currentPost.value.likeCount + (nextLiked ? 1 : -1),
          ),
        }
      }
      return nextLiked
    } catch (error: unknown) {
      engagementError.value = getPostErrorMessage(
        error,
        currentlyLiked ? '取消点赞失败，请稍后重试。' : '点赞失败，请稍后重试。',
      )
      throw error
    } finally {
      likingPost.value = false
    }
  }

  async function togglePostAuthorFollowAction(
    authorId: string,
    currentlyFollowing: boolean,
  ): Promise<boolean> {
    if (!authorId || followingAuthorId.value) return currentlyFollowing

    followingAuthorId.value = authorId
    clearEngagementErrorAction()

    try {
      if (currentlyFollowing) {
        await unfollowUserRequestAction(authorId)
      } else {
        await followUserRequestAction(authorId)
      }

      const nextFollowing = !currentlyFollowing
      if (currentPost.value?.author?._id === authorId) {
        currentPost.value = {
          ...currentPost.value,
          isFollowing: nextFollowing,
        }
      }
      return nextFollowing
    } catch (error: unknown) {
      engagementError.value = getPostErrorMessage(
        error,
        currentlyFollowing
          ? '取消关注失败，请稍后重试。'
          : '关注失败，请稍后重试。',
      )
      throw error
    } finally {
      followingAuthorId.value = ''
    }
  }

  function setPreviewDraftAction(
    postId: string,
    snapshot: PostEditorSnapshot,
    assets?: PostPreviewAssets,
  ): void {
    previewDrafts.value = {
      ...previewDrafts.value,
      [postId]: snapshot,
    }
    if (assets) {
      previewAssets.value = {
        ...previewAssets.value,
        [postId]: assets,
      }
    }
  }

  function getPreviewDraftAction(postId: string): PostEditorSnapshot | null {
    return previewDrafts.value[postId] ?? null
  }

  function getPreviewAssetsAction(postId: string): PostPreviewAssets | null {
    return previewAssets.value[postId] ?? null
  }

  function clearPreviewDraftAction(postId: string): void {
    const nextDrafts = { ...previewDrafts.value }
    delete nextDrafts[postId]
    previewDrafts.value = nextDrafts

    const nextAssets = { ...previewAssets.value }
    delete nextAssets[postId]
    previewAssets.value = nextAssets
  }

  return {
    currentPost,
    homePosts,
    rankingPosts,
    categoryTree,
    comments,
    previewDrafts,
    previewAssets,
    isLoading,
    homeLoading,
    rankingLoading,
    isSaving,
    isUploading,
    uploadProgress,
    categoriesLoading,
    commentsLoading,
    commentSubmitting,
    commentDeletingId,
    followingAuthorId,
    likingPost,
    postError,
    categoriesError,
    engagementError,
    clearPostErrorAction,
    clearEngagementErrorAction,
    fetchHomePostsAction,
    fetchRankingPostsAction,
    createPostAction,
    fetchPostDetailAction,
    updatePostAction,
    uploadPostImageAction,
    fetchCategoryTreeAction,
    fetchPostCommentsAction,
    createPostCommentAction,
    deletePostCommentAction,
    togglePostLikeAction,
    togglePostAuthorFollowAction,
    setPreviewDraftAction,
    getPreviewDraftAction,
    getPreviewAssetsAction,
    clearPreviewDraftAction,
  }
})
