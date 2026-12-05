import {
  Notification,
  NotificationCategory,
  INotificationAction,
} from '../models/Notification'
import { Comment } from '../models/Comment'
import { Post } from '../models/Post'
import { User } from '../models/User'
import { getUnreadCountFromCache, incrUnreadCount, resetUnreadCount } from '../utils/redis'

interface CreateNotificationInput {
  receiver: string
  sender?: string
  type: 'like' | 'comment' | 'follow' | 'reply' | 'system'
  category?: NotificationCategory
  code?: string
  title?: string
  content?: string
  actions?: INotificationAction[]
  target?: string
  targetType?: 'post' | 'comment'
}

interface NotificationListParams {
  page?: number
  limit?: number
  category?: string
  timeFilter?: string
  readFilter?: string
  keyword?: string
}

const initializedReceiverIds = new Set<string>()

export const notificationService = {
  async ensureSeeded(userId: string) {
    if (!userId || initializedReceiverIds.has(userId)) {
      return
    }
    const existingCount = await Notification.countDocuments({ receiver: userId })
    if (existingCount > 0) {
      initializedReceiverIds.add(userId)
      return
    }

    const now = Date.now()
    const hourMs = 3600 * 1000
    const dayMs = 24 * hourMs

    const [sampleSender, samplePost] = await Promise.all([
      User.findOne({ _id: { $ne: userId } })
        .select('_id username nickname')
        .lean(),
      Post.findOne({ visibility: 'public' }).select('_id title').lean(),
    ])
    const senderName = sampleSender?.nickname || sampleSender?.username || '陈默'
    const postTitle =
      samplePost?.title || '数字时代的沉默：为何我们失去了深度交流的能力'

    await Notification.insertMany([
      {
        receiver: userId,
        sender: sampleSender?._id ?? null,
        type: 'comment',
        category: 'comments',
        code: 'COMMENT_01',
        title: `${senderName} 评论了《${postTitle}》`,
        content:
          '“低频”不只是发布节奏，更是一种拒绝被推荐流时间规训的主动选择。期待继续展开这个方向。',
        target: samplePost?._id ?? null,
        targetType: samplePost ? 'post' : null,
        isRead: false,
        actions: [
          { id: 'view-thread', label: '查看讨论', primary: true },
          { id: 'ignore', label: '忽略' },
        ],
        createdAt: new Date(now - 2 * hourMs),
      },
      {
        receiver: userId,
        sender: sampleSender?._id ?? null,
        type: 'like',
        category: 'private',
        code: 'LIKE_01',
        title: `${senderName} 赞赏了《${postTitle}》`,
        content: '读完文章后深有共鸣，已加入个人精选收藏。',
        target: samplePost?._id ?? null,
        targetType: samplePost ? 'post' : null,
        isRead: false,
        actions: [
          { id: 'details', label: '查看文章', primary: true },
          { id: 'ignore', label: '归档' },
        ],
        createdAt: new Date(now - 5 * hourMs),
      },
      {
        receiver: userId,
        type: 'system',
        category: 'system',
        code: 'SYSTEM_01',
        title: `作品《${postTitle}》入选精选专题`,
        content:
          '由于独特的纯平面高对比度视觉语言与清晰的工程架构剖析，该文章已被官方“结构与设计”专题收录。',
        target: samplePost?._id ?? null,
        targetType: samplePost ? 'post' : null,
        isRead: false,
        actions: [
          { id: 'details', label: '查看详情', primary: true },
          { id: 'ignore', label: '忽略' },
        ],
        createdAt: new Date(now - 1 * dayMs),
      },
      {
        receiver: userId,
        type: 'system',
        category: 'system',
        code: 'SECURITY',
        title: '账号安全巡检正常',
        content: '系统已完成本周令牌与设备安全核验，当前登录态与刷新队列运行正常。',
        isRead: true,
        actions: [{ id: 'security', label: '安全设置', primary: true }],
        createdAt: new Date(now - 3 * dayMs),
      },
    ])

    initializedReceiverIds.add(userId)
  },

  async create(data: CreateNotificationInput) {
    if (data.sender && data.receiver === data.sender) return
    const category: NotificationCategory =
      data.category ||
      (data.type === 'comment' || data.type === 'reply'
        ? 'comments'
        : data.type === 'like' || data.type === 'follow'
          ? 'private'
          : 'system')

    const code =
      data.code ||
      (category === 'comments'
        ? 'COMMENT'
        : category === 'private'
          ? 'INTERACT'
          : 'SYSTEM')

    let senderName = '一位创作者'
    if (data.sender) {
      const senderDoc = await User.findById(data.sender)
        .select('nickname username')
        .lean()
      if (senderDoc) {
        senderName = senderDoc.nickname || senderDoc.username || senderName
      }
    }

    let resolvedPostId = data.targetType === 'post' ? data.target : undefined
    let postTitle = ''
    let commentExcerpt = ''

    if (data.target && data.targetType === 'comment') {
      const commentDoc = await Comment.findById(data.target)
        .select('post content')
        .lean()
      if (commentDoc) {
        resolvedPostId = String(commentDoc.post)
        commentExcerpt = commentDoc.content
      }
    }

    if (resolvedPostId) {
      const postDoc = await Post.findById(resolvedPostId).select('title').lean()
      if (postDoc?.title) {
        postTitle = postDoc.title
      }
    }

    const title =
      data.title ||
      (data.type === 'comment'
        ? `${senderName} 评论了${postTitle ? `《${postTitle}》` : '你的文章'}`
        : data.type === 'reply'
          ? `${senderName} 回复了你在${postTitle ? `《${postTitle}》` : '文章'}中的评论`
          : data.type === 'like'
            ? `${senderName} 赞赏了${postTitle ? `《${postTitle}》` : '你的作品'}`
            : data.type === 'follow'
              ? `${senderName} 关注了你的作者空间`
              : '系统通知')

    const content =
      data.content ||
      commentExcerpt ||
      (data.type === 'like'
        ? `${senderName} 对你的独立表达表示赞赏。`
        : data.type === 'follow'
          ? `${senderName} 关注了你的个人创作空间。`
          : '你的作品收到了新的互动回声。')

    const defaultActions: INotificationAction[] =
      data.type === 'comment' || data.type === 'reply'
        ? [
            { id: 'view-thread', label: '查看讨论', primary: true },
            { id: 'ignore', label: '忽略' },
          ]
        : data.type === 'like' && resolvedPostId
          ? [
              { id: 'details', label: '查看文章', primary: true },
              { id: 'ignore', label: '归档' },
            ]
          : [{ id: 'read', label: '确认已读', primary: true }]

    await Notification.create({
      ...data,
      target: resolvedPostId || data.target || null,
      targetType: resolvedPostId ? 'post' : data.targetType || null,
      category,
      code,
      title,
      content,
      actions: data.actions?.length ? data.actions : defaultActions,
    })
    await incrUnreadCount(data.receiver)
  },

  async getList(userId: string, params: NotificationListParams = {}) {
    await this.ensureSeeded(userId)

    const page = Math.max(1, Number(params.page ?? 1))
    const limit = Math.min(50, Math.max(1, Number(params.limit ?? 30)))
    const skip = (page - 1) * limit

    const filter: Record<string, unknown> = { receiver: userId }

    if (params.category && ['system', 'private', 'comments'].includes(params.category)) {
      filter.category = params.category
    }

    if (params.readFilter === 'unread') {
      filter.isRead = false
    } else if (params.readFilter === 'read') {
      filter.isRead = true
    }

    if (params.timeFilter === 'three-days') {
      filter.createdAt = { $gte: new Date(Date.now() - 3 * 24 * 3600 * 1000) }
    } else if (params.timeFilter === 'week') {
      filter.createdAt = { $gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) }
    }

    if (params.keyword && params.keyword.trim()) {
      const escaped = params.keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$or = [{ title: regex }, { content: regex }, { code: regex }]
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'username nickname avatar')
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ receiver: userId, isRead: false }),
    ])

    return { notifications, total, unreadCount, page, limit }
  },

  async markRead(notificationId: string, userId: string) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, receiver: userId },
      { $set: { isRead: true } },
      { new: true }
    ).lean()
    const unreadCount = await Notification.countDocuments({ receiver: userId, isRead: false })
    if (unreadCount === 0) {
      await resetUnreadCount(userId)
    }
    return { notification, unreadCount }
  },

  async markAllRead(userId: string, category?: string) {
    const filter: Record<string, unknown> = { receiver: userId, isRead: false }
    if (category && ['system', 'private', 'comments'].includes(category)) {
      filter.category = category
    }
    await Notification.updateMany(filter, { isRead: true })
    const unreadCount = await Notification.countDocuments({ receiver: userId, isRead: false })
    if (unreadCount === 0) {
      await resetUnreadCount(userId)
    }
    return { unreadCount }
  },

  async remove(notificationId: string, userId: string) {
    await Notification.findOneAndDelete({ _id: notificationId, receiver: userId })
    const unreadCount = await Notification.countDocuments({ receiver: userId, isRead: false })
    if (unreadCount === 0) {
      await resetUnreadCount(userId)
    }
    return { unreadCount }
  },

  async getUnreadCount(userId: string) {
    await this.ensureSeeded(userId)
    const cached = await getUnreadCountFromCache(userId)
    if (cached > 0) return cached
    return Notification.countDocuments({ receiver: userId, isRead: false })
  },
}
