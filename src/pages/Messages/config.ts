import type {
  MessageCategoryOption,
  MessageFilterOption,
  MessageReadFilter,
  MessageRecord,
  MessageTimeFilter,
} from './type'

export const messageCategories: MessageCategoryOption[] = [
  { id: 'system', label: '系统通知' },
  { id: 'private', label: '私信' },
  { id: 'comments', label: '评论' },
]

export const messageTimeFilters: Array<MessageFilterOption<MessageTimeFilter>> = [
  { id: 'all', label: '全部时间' },
  { id: 'three-days', label: '最近三天' },
  { id: 'week', label: '本周' },
]

export const messageReadFilters: Array<MessageFilterOption<MessageReadFilter>> = [
  { id: 'all', label: '全部状态' },
  { id: 'unread', label: '未读消息' },
  { id: 'read', label: '已读消息' },
]

export const initialMessages: MessageRecord[] = [
  {
    id: 'featured-article',
    category: 'system',
    code: 'SYSTEM_01',
    title: '您的作品《虚无主义的现代性》被收录至专题',
    content:
      '尊敬的用户，您的深度解析文章《虚无主义的现代性：从黑格尔到数字时代》由于其独特的视觉呈现与深刻的内容剖析，已被官方“哲学之光”专题正式收录。您将获得额外的流量曝光支持。',
    createdAt: '2023.10.24 14:30',
    daysAgo: 0,
    unread: true,
    actions: [
      { id: 'details', label: '查看详情', primary: true },
      { id: 'ignore', label: '忽略' },
    ],
  },
  {
    id: 'security-login',
    category: 'system',
    code: 'SECURITY',
    title: '账号异地登录提醒',
    content:
      '系统检测到您的账号于 09:11 在上海市进行了新的设备登录。如果这不是您的操作，请立即修改密码并联系安全支持团队。安全是无言社区的首要准则。',
    createdAt: '2023.10.23 09:12',
    daysAgo: 1,
    unread: false,
    actions: [{ id: 'security', label: '安全设置', primary: true }],
  },
  {
    id: 'visual-update',
    category: 'system',
    code: 'UPDATE',
    title: '无言 V3.0 “野兽派”视觉系统上线',
    content:
      '无言社区视觉系统迎来重大更新。我们抛弃了所有圆角、阴影与柔和色调，回归印刷时代的刚硬骨架。欢迎体验极致的阅读纯粹感。每一个像素都在宣告着理性的主权。',
    createdAt: '2023.10.22 18:00',
    daysAgo: 2,
    unread: true,
    actions: [{ id: 'view-update', label: '立即查看', primary: true }],
  },
  {
    id: 'creator-salon',
    category: 'system',
    code: 'EVENT',
    title: '年度创作者沙龙邀请函',
    content:
      '您受邀参加即将在北京举行的“无言·解构”年度线下创作者闭门沙龙。届时将有数十位顶级独立评论家与设计师参与。请确认您的出席情况以获取专属通行证。',
    createdAt: '2023.10.21 11:45',
    daysAgo: 3,
    unread: true,
    actions: [
      { id: 'accept', label: '接受邀请', primary: true },
      { id: 'decline', label: '婉拒' },
    ],
  },
  {
    id: 'editor-message',
    category: 'private',
    code: 'EDITOR',
    title: '关于首页专题稿件的编辑建议',
    content:
      '你好，我们很喜欢你关于数字出版的观察。第二章节的论证还可以再收紧一些，如果方便，希望本周内看到修订版本。',
    createdAt: '2023.10.24 10:08',
    daysAgo: 0,
    unread: true,
    actions: [{ id: 'reply', label: '回复私信', primary: true }],
  },
  {
    id: 'reader-message',
    category: 'private',
    code: 'READER',
    title: '读者来信：关于留白与节奏',
    content:
      '读完你的文章后，我重新调整了自己的阅读页面。谢谢你把形式背后的理由讲得如此清楚。',
    createdAt: '2023.10.20 21:16',
    daysAgo: 4,
    unread: false,
    actions: [{ id: 'reply', label: '回复私信', primary: true }],
  },
  {
    id: 'comment-one',
    category: 'comments',
    code: 'COMMENT',
    title: '陈默评论了《算法时代的个人书写》',
    content:
      '“低频”不只是发布节奏，也是一种拒绝被平台时间规训的主动选择。期待你继续展开这个方向。',
    createdAt: '2023.10.24 08:42',
    daysAgo: 0,
    unread: true,
    actions: [
      { id: 'reply', label: '回复评论', primary: true },
      { id: 'view-article', label: '查看原文' },
    ],
  },
  {
    id: 'comment-two',
    category: 'comments',
    code: 'COMMENT',
    title: '林幽回复了你的评论',
    content:
      '同意。字体的权力并不只来自字号，也来自它在页面中被分配到的空间与停顿。',
    createdAt: '2023.10.19 17:20',
    daysAgo: 5,
    unread: false,
    actions: [{ id: 'view-thread', label: '查看讨论', primary: true }],
  },
]
