import bcrypt from 'bcryptjs'
import fs from 'fs'
import mongoose, { Types } from 'mongoose'
import path from 'path'
import { env } from './index'
import { Category } from '../models/Category'
import { Collection } from '../models/Collection'
import { Comment } from '../models/Comment'
import { Follow } from '../models/Follow'
import { Like } from '../models/Like'
import { Notification } from '../models/Notification'
import { Post } from '../models/Post'
import { User } from '../models/User'
import { ViewLog } from '../models/ViewLog'
import { logger } from '../utils/logger'

let connected = false

interface CategorySeed {
  name: string
  slug?: string
  description?: string
  children?: CategorySeed[]
}

interface UserSeed {
  username: string
  email: string
  nickname: string
  avatar: string
  bio: string
}

interface CommentReplySeed {
  authorUsername: string
  replyToUsername: string
  content: string
  hoursAfterRoot: number
  likerUsernames: string[]
}

interface CommentThreadSeed {
  authorUsername: string
  content: string
  hoursAgo: number
  likerUsernames: string[]
  replies?: CommentReplySeed[]
}

interface PostSeed {
  title: string
  authorUsername: string
  summary: string
  content_html: string
  cover: string
  tags: string[]
  categoryName: string
  viewCount: number
  readTime: number
  daysAgo: number
  likerUsernames: string[]
  collectorUsernames: string[]
  comments: CommentThreadSeed[]
}

const AVATARS = {
  wuyan:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBRYxpxZOkkwBv8VIAQLXpWkg4M6T5RIWvhCm_1iKs0gdOPxodkbDjs6LLkgjprs2vVa571reOuji5I7Ql5DEhxmY_eYlRFVxp6JjlC4ha_smVxo4bze4oDxLHitk0Dx87R0B_UkoxNjLgxAijMJkJeTsO_GMg-BgXBFBFnoSGsrnRDnd7uKR5utjo1l2uoFUk2K4-bxTJXcS70-U-4lnui4UohbGFuTH8UhXPwa4-ZJmLEs5v5UeHH6giUehFLfbhxvqB8LHztNKE',
  chenmo:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBXI9S-UqnG6dAybZ8jae37U9Y4fQMAsSIYO0VBZIt_ulhKeJknFxr6QCglAjjv6wUKY8U7JBxg9dWJI_gy71Img7vSJnOX6ivJQJCaTVyO3miKHu7jTvXcEyAdy1z1ugjnpniISW5TpNEtKcAZKwjKvDJ3nDsOJVsxizp5-dW8WDkHUoi6-TkFSbLZ-be2h2dbm3i6K2PJnuizTiLWGrUtjNKbuc0nHOMNS0Ve4k4Y0TAn0YA6Czo5vUxe1XWYCetCaC9AiWjGckw',
  linyouyou:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDsy_zVsKFCWMk1cP8zi0HlTPuvPHf48plLefWNi6yM-hhxOWr3_CCaztL4tGdrOk67Vko2MOh3M-LJJCxTvag6uZy7Gb3XjvNwqPSC5mYZhXUarxIdRE-jv9QrQsIWP0gtWeicgM2thCS-lYmf8Q1fZkkLJEndXNirDbr_7URcCD1IZIxjPK9Nh5qUqoMgfaoMOjPpdyyjnxsm5MqPyb4k3vNpOkyxEMReHpzo-cAYz8HWBVo8-JtZpyX2RMgqJPWVcQOQQ_7mq_s',
  suran:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCs9unQuALdvz3BmQfLHVYNdg2KMUA3Kg47MyFXXxvxs8XGPp3CXfMNVlr-ZXDKeqSw-qeoU_lZk4E1FypgMVn77plOoPZjNs15T3uwhQyDNv20jm5CQ7sAWs1SpvSFxcGybiPHlMThaoKK5B2clpHXq0MkSa0Pi9uPZ7-JSveBmYuZt4yjGO1Dv7M5m_VwxiN686UC9AS9Ft6oB8467s2Nc4jGl049OdE1WKwAPKwMqmnFoR-fNrGNQdUKAjbCTOkgH3lUGqXyY8M',
  zhouye:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCMr_YhKMgjnSx0fJ6ofmE-Czo0BkXZshWrhxAti5hkVOzriuiw41lvikjBEyw5GdLE0dMRUyipwDYDR7cVZRfYjFrTRTMS5DAbp8U4aZ9xKL1RcQGBJd54no5cNnaCwnPAaFQ6HY3WJ3ekRuDl6DXQO4NTSe37TwjVb1bbqmUGkyhU-JBPHXpyxHakpHcx5TgCV0-j03L7rUsYFI1RfB8MWQ8nAcswuTpanqnDqnfPl7xiJe0ZvIUkQpbznzocH2kt02R_DqjDBo8',
}

function createMonochromeAvatarDataUri(label: string, inverted = false): string {
  const bg = inverted ? '#ffffff' : '#0a0a0a'
  const fg = inverted ? '#0a0a0a' : '#ffffff'
  const border = inverted ? '#0a0a0a' : '#ffffff'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" fill="${bg}"/><rect x="6" y="6" width="108" height="108" fill="none" stroke="${border}" stroke-width="6"/><line x1="6" y1="32" x2="114" y2="32" stroke="${border}" stroke-width="4"/><circle cx="20" cy="19" r="4" fill="${fg}"/><text x="60" y="84" text-anchor="middle" fill="${fg}" font-family="sans-serif" font-weight="900" font-size="42">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const defaultCategories: CategorySeed[] = [
  {
    name: '前端',
    description: '前端开发相关技术',
    children: [
      { name: 'vue', description: 'Vue.js 框架' },
      { name: 'React', description: 'React 框架' },
    ],
  },
  {
    name: '后端',
    description: '后端开发相关技术',
    children: [
      { name: 'python', description: 'Python 语言' },
      { name: 'nodejs', description: 'Node.js 运行时' },
    ],
  },
  {
    name: '算法',
    description: '数据结构与算法',
  },
  {
    name: '深度学习',
    description: '深度学习与神经网络',
    children: [
      { name: '分类', description: '图像分类任务' },
      { name: '分割', description: '图像分割任务' },
      { name: 'nlp', description: '自然语言处理' },
    ],
  },
]

const seedUsers: UserSeed[] = [
  {
    username: 'wuyan_author',
    email: 'pctjub_@deepmails.org',
    nickname: '无言创作者',
    avatar: AVATARS.wuyan,
    bio: '以文字、结构与高对比度表达真实。专注前端架构、数字排版与独立出版。',
  },
  {
    username: 'chen_mo',
    email: 'chenmo@wuyan.org',
    nickname: '陈默',
    avatar: AVATARS.chenmo,
    bio: '系统架构师，关注分布式存储、本地优先软件（Local-First）与极简主义工程。',
  },
  {
    username: 'lin_youyou',
    email: 'linyouyou@wuyan.org',
    nickname: '林幽幽',
    avatar: AVATARS.linyouyou,
    bio: '独立平面设计师与数字排版研究者，探索瑞士国际主义网格秩序与字体张力。',
  },
  {
    username: 'su_ran',
    email: 'suran@wuyan.org',
    nickname: '苏然',
    avatar: AVATARS.suran,
    bio: '算法与自然语言处理研究员，思考大模型时代的注意力机制与人类慢速阅读。',
  },
  {
    username: 'zhou_ye',
    email: 'zhouye@wuyan.org',
    nickname: '周野',
    avatar: AVATARS.zhouye,
    bio: '现代建筑评论人，记录城市混凝土空间、清水模板与数字野兽派美学。',
  },
  {
    username: 'lu_xing',
    email: 'luxing@wuyan.org',
    nickname: '陆行',
    avatar: createMonochromeAvatarDataUri('陆', false),
    bio: '前端技术负责人，深耕 Vue 3 响应式编译优化与富文本编辑器内核。',
  },
  {
    username: 'gu_qing',
    email: 'guqing@wuyan.org',
    nickname: '顾清',
    avatar: createMonochromeAvatarDataUri('顾', true),
    bio: '独立出版人与技术专栏作者，持续书写慢速时代的阅读思考。',
  },
  {
    username: 'shen_zhou',
    email: 'shenzhou@wuyan.org',
    nickname: '沈舟',
    avatar: createMonochromeAvatarDataUri('沈', false),
    bio: '开源工具链维护者，热衷终端工具、编译器设计与机械键盘触觉反馈。',
  },
  {
    username: 'tang_wan',
    email: 'tangwan@wuyan.org',
    nickname: '唐晚',
    avatar: createMonochromeAvatarDataUri('唐', true),
    bio: '视觉艺术策展人，研究高对比度黑白摄影与展览空间留白。',
  },
  {
    username: 'xu_che',
    email: 'xuche@wuyan.org',
    nickname: '许澈',
    avatar: createMonochromeAvatarDataUri('许', false),
    bio: '后端基础设施工程师，专注 Node.js 与 Python 高并发服务治理。',
  },
  {
    username: 'bai_lu',
    email: 'bailu@wuyan.org',
    nickname: '白鹭',
    avatar: createMonochromeAvatarDataUri('白', true),
    bio: '认知心理学研究者，关注数字媒介界面对深度阅读记忆的影响。',
  },
  {
    username: 'jiang_he',
    email: 'jianghe@wuyan.org',
    nickname: '江河',
    avatar: createMonochromeAvatarDataUri('江', false),
    bio: '独立交互开发者，偏好纯几何图形、单色像素与程序化生成艺术。',
  },
]

const defaultHeroCover =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAIzOYqQJJ0d0-eMo6YN5zJ-TkdTY-Xu6frcQaWVLpN6Bn4vzX6INfjZlLd7zocEJxAqTR60ujl34wYaqPb30P1lIlzlCRJAJAKJqjpgiL_dMd-KNeqHFuuWbh1eKELsrawF0pB9wMSVknSFaJ4dDyyWyQzrYbP-ODjjj4zbxCGJvgyobAUP1_a1A7YB0JnOZkcbPA2Osr7bCql71xiziXCkB9UDyW3eicyywfF-9YhH5k335IVcgDE645GRbvH9Utml0Em4Zafc3A'

const seedPosts: PostSeed[] = [
  {
    title: '数字时代的沉默：为何我们失去了深度交流的能力',
    authorUsername: 'wuyan_author',
    summary:
      '在高频信息流与碎片化反馈的包围下，深度思考与长文阅读正在成为一种稀缺的抵抗姿态。本文探讨结构化表达如何重建精神连接。',
    content_html:
      '<h2>碎片化浪潮中的失语症</h2><p>当我们习惯了以秒为单位刷过信息流，语言逐渐退化为情绪标签与简短口号。真正的交流需要留白、上下文与严密的逻辑推演。</p><h2>回归长文与网格秩序</h2><p>在无言（Wuyan）的设计哲学中，4px 的刚性边框与黑白二元对比正是为了隔绝外部噪音，让写作者与阅读者重新进入深度对话的场域。</p><blockquote>沉默不是空无，而是剔除浮华修饰后的高密度表达。</blockquote><h2>重建慢速阅读契约</h2><p>当一篇文章具备清晰的章节骨架与克制的视觉节奏，读者便不再是被算法驱赶的浏览者，而是共同完成思考的合著者。</p>',
    cover: defaultHeroCover,
    tags: ['ESSAY', 'PHILOSOPHY', 'DIGITAL'],
    categoryName: 'nlp',
    viewCount: 82400,
    readTime: 10,
    daysAgo: 9,
    likerUsernames: [
      'chen_mo',
      'lin_youyou',
      'su_ran',
      'zhou_ye',
      'lu_xing',
      'gu_qing',
      'shen_zhou',
      'tang_wan',
      'xu_che',
      'bai_lu',
      'jiang_he',
      'wuyan_author',
    ],
    collectorUsernames: ['chen_mo', 'lin_youyou', 'su_ran', 'gu_qing', 'bai_lu'],
    comments: [
      {
        authorUsername: 'chen_mo',
        content:
          '非常认同“沉默不是空无，而是剔除浮华修饰后的高密度表达”。做系统架构也是如此，删掉冗余抽象之后，核心数据流才会清晰浮现。',
        hoursAgo: 180,
        likerUsernames: ['wuyan_author', 'lin_youyou', 'su_ran', 'lu_xing'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'chen_mo',
            content:
              '没错，代码架构与长文写作本质上都在处理复杂度。克制的边界反而能承载更大的信息量。',
            hoursAfterRoot: 3,
            likerUsernames: ['chen_mo', 'gu_qing'],
          },
          {
            authorUsername: 'xu_che',
            replyToUsername: 'chen_mo',
            content: '同感，最近在重构日志管线，砍掉花哨的中间层后吞吐量反而翻倍了。',
            hoursAfterRoot: 8,
            likerUsernames: ['chen_mo'],
          },
        ],
      },
      {
        authorUsername: 'lin_youyou',
        content:
          '4px 的刚性边框在视觉上就像老式铅字印刷的版心线，给人一种非常安心的阅读边界感。',
        hoursAgo: 140,
        likerUsernames: ['wuyan_author', 'zhou_ye', 'tang_wan'],
        replies: [
          {
            authorUsername: 'zhou_ye',
            replyToUsername: 'lin_youyou',
            content: '就像建筑里的承重墙直接裸露出来，不需要多余的石膏线装饰。',
            hoursAfterRoot: 5,
            likerUsernames: ['lin_youyou', 'wuyan_author'],
          },
        ],
      },
      {
        authorUsername: 'bai_lu',
        content:
          '从认知心理学角度看，高对比度与固定网格能显著降低视觉搜寻成本，让工作记忆集中在语义理解本身。',
        hoursAgo: 96,
        likerUsernames: ['wuyan_author', 'su_ran', 'gu_qing'],
      },
      {
        authorUsername: 'gu_qing',
        content:
          '已经把这篇推荐给编辑部的同事了。在短视频时代坚持长文容器，本身就是一种珍贵的立场。',
        hoursAgo: 48,
        likerUsernames: ['wuyan_author', 'chen_mo'],
      },
    ],
  },
  {
    title: '消解：现代建筑中的留白哲学',
    authorUsername: 'wuyan_author',
    summary:
      '在极简主义过载的今天，我们如何重新审视建筑中的“无”。这不仅仅是空间上的留存，而是一种对结构强度的克制表达。',
    content_html:
      '<h2>空间的负形与张力</h2><p>现代主义建筑并非单纯地做减法。当我们移除装饰性的线脚与涂装，裸露的混凝土与钢结构本身就成为了空间叙事的主角。</p><h2>从实体建筑到数字界面</h2><p>界面的网格系统同样遵循这一法则：没有圆角、没有投影、没有渐变，每一条分割线都承担着真实的结构功能。</p><h2>光影与时间的刻度</h2><p>留白不是未完成，而是为阅读者的目光预留停顿的呼吸区。</p>',
    cover: '',
    tags: ['ARCHITECTURE', 'BRUTALISM', 'PHILOSOPHY'],
    categoryName: 'vue',
    viewCount: 45200,
    readTime: 8,
    daysAgo: 6,
    likerUsernames: [
      'zhou_ye',
      'lin_youyou',
      'tang_wan',
      'chen_mo',
      'lu_xing',
      'gu_qing',
      'shen_zhou',
      'bai_lu',
      'jiang_he',
      'wuyan_author',
    ],
    collectorUsernames: ['zhou_ye', 'lin_youyou', 'tang_wan', 'jiang_he'],
    comments: [
      {
        authorUsername: 'zhou_ye',
        content:
          '从路易·康到安藤忠雄，混凝土的留白从来不是冷漠，而是把结构力学的诚实直接呈现在观者面前。数字界面的直角网格也是同理。',
        hoursAgo: 120,
        likerUsernames: ['wuyan_author', 'lin_youyou', 'tang_wan'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'zhou_ye',
            content:
              '周老师说得太准了，当时设计这套阅读器版式时，很大程度就受到了粗野主义建筑立面分割的启发。',
            hoursAfterRoot: 4,
            likerUsernames: ['zhou_ye', 'tang_wan'],
          },
        ],
      },
      {
        authorUsername: 'tang_wan',
        content:
          '在展厅策展时我们也常讨论“负空间”。当画面和墙面完全靠硬朗的线条切割时，观众的注意力反而最集中。',
        hoursAgo: 84,
        likerUsernames: ['wuyan_author', 'zhou_ye'],
      },
      {
        authorUsername: 'lu_xing',
        content:
          '把这套留白哲学落实到前端组件里，最直观的感受就是 CSS 变得极其干净，没有任何模糊的阴影与多余包装层。',
        hoursAgo: 36,
        likerUsernames: ['wuyan_author', 'chen_mo', 'shen_zhou'],
        replies: [
          {
            authorUsername: 'shen_zhou',
            replyToUsername: 'lu_xing',
            content: '零圆角 + 零阴影，渲染性能拉满，视觉上也干脆利落。',
            hoursAfterRoot: 2,
            likerUsernames: ['lu_xing', 'wuyan_author'],
          },
        ],
      },
    ],
  },
  {
    title: '数字排版的权力斗争',
    authorUsername: 'lin_youyou',
    summary:
      '当字号成为唯一的等级制度，装饰性的消失意味着什么？我们正在经历一场从拟物化到纯粹结构化的彻底转型。',
    content_html:
      '<h2>字号即秩序</h2><p>在瑞士国际主义平面设计传统中，标题与正文的尺度对比直接确立了阅读的先后次序。Bricolage Grotesque 强烈的光学字重与墨水陷阱赋予了数字标题如同铅字印刷般的雕刻感。</p><h2>网格的边界</h2><p>当所有卡片共享 2px 与 4px 的纯白边框，排版不再依赖虚幻的阴影浮起，而是依靠严丝合缝的几何切割。</p><h2>中西文字体的混排张力</h2><p>思源黑体的稳健骨架与等宽字体 JetBrains Mono 的机械节拍相结合，让技术长文兼具人文温度与工程精度。</p>',
    cover: '',
    tags: ['TYPOGRAPHY', 'DIGITAL', 'DESIGN'],
    categoryName: 'React',
    viewCount: 38100,
    readTime: 12,
    daysAgo: 5,
    likerUsernames: [
      'wuyan_author',
      'chen_mo',
      'zhou_ye',
      'lu_xing',
      'gu_qing',
      'tang_wan',
      'bai_lu',
      'jiang_he',
      'shen_zhou',
    ],
    collectorUsernames: ['wuyan_author', 'zhou_ye', 'gu_qing', 'tang_wan'],
    comments: [
      {
        authorUsername: 'wuyan_author',
        content:
          'Bricolage Grotesque 与思源黑体的搭配确实惊艳，尤其是大字号标题下的字怀与墨水陷阱细节，极具宣言感。',
        hoursAgo: 100,
        likerUsernames: ['lin_youyou', 'zhou_ye', 'tang_wan'],
        replies: [
          {
            authorUsername: 'lin_youyou',
            replyToUsername: 'wuyan_author',
            content:
              '谢谢！为了调校中英文基线对齐和紧凑字距，当时反复对比了十几组字重组合。',
            hoursAfterRoot: 2,
            likerUsernames: ['wuyan_author', 'gu_qing'],
          },
        ],
      },
      {
        authorUsername: 'jiang_he',
        content:
          '等宽字体用来做元数据编号（01 / 02 / 03）和时间戳，真的有种瑞士火车站时刻表的精密感。',
        hoursAgo: 72,
        likerUsernames: ['lin_youyou', 'shen_zhou'],
      },
      {
        authorUsername: 'gu_qing',
        content:
          '纸质书排版讲究“版心率”，数字屏幕如果放弃无意义的悬浮卡片，用通栏分割线来组织章节，阅读体验反而更接近精装书。',
        hoursAgo: 30,
        likerUsernames: ['lin_youyou', 'wuyan_author'],
      },
    ],
  },
  {
    title: '算法时代的个人书写',
    authorUsername: 'wuyan_author',
    summary:
      '在被推荐系统支配的阅读环境中，有意识地书写一种“低频”的内容。拒绝关键词优化，回归对文字本身节奏的雕琢。',
    content_html:
      '<h2>对抗推荐流的时间规训</h2><p>算法偏爱即时情绪与高频更新，但值得反复重读的文字往往诞生于漫长的推敲。保持独立书写，意味着主动选择自己的时间节律。</p><h2>结构化思维的沉淀</h2><p>通过 Markdown 与结构化富文本，我们将零散的洞见固化为可检索、可引用的知识节点。</p>',
    cover: '',
    tags: ['WRITING', 'ALGORITHM'],
    categoryName: '算法',
    viewCount: 29402,
    readTime: 6,
    daysAgo: 3,
    likerUsernames: [
      'chen_mo',
      'su_ran',
      'lin_youyou',
      'gu_qing',
      'lu_xing',
      'bai_lu',
      'xu_che',
      'shen_zhou',
    ],
    collectorUsernames: ['su_ran', 'gu_qing', 'bai_lu'],
    comments: [
      {
        authorUsername: 'chen_mo',
        content:
          '“低频”不只是发布节奏，更是一种拒绝被推荐流时间规训的主动选择。期待继续展开这个方向。',
        hoursAgo: 64,
        likerUsernames: ['wuyan_author', 'su_ran', 'gu_qing'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'chen_mo',
            content:
              '下一篇准备写写如何用本地知识图谱管理长文草稿，把低频写作变成长期复利。',
            hoursAfterRoot: 3,
            likerUsernames: ['chen_mo', 'su_ran'],
          },
        ],
      },
      {
        authorUsername: 'su_ran',
        content:
          '作为每天训练推荐和排序模型的人，我私下最爱读的恰恰是这种不迎合任何热门关键词的独立长文。',
        hoursAgo: 40,
        likerUsernames: ['wuyan_author', 'chen_mo', 'bai_lu'],
        replies: [
          {
            authorUsername: 'bai_lu',
            replyToUsername: 'su_ran',
            content: '算法越强大，人类带有主观棱角与真实困惑的书写就越珍贵。',
            hoursAfterRoot: 5,
            likerUsernames: ['su_ran', 'wuyan_author'],
          },
        ],
      },
    ],
  },
  {
    title: '2024 年度无言宣言：文字是唯一的武器',
    authorUsername: 'wuyan_author',
    summary:
      '在这个图像过剩的时代，我们选择回归文字。无言不代表沉默，而是剔除虚伪修饰后的真实。我们主张一种高对比度的生活方式：黑即是黑，白即是白。',
    content_html:
      '<h2>剔除一切视觉噪音</h2><p>无言社区拒绝千篇一律的柔和卡片与弥散阴影。我们相信，当界面退后为绝对的黑白网格，思想的锋芒才能真正显现。</p><h2>写给独立创作者</h2><p>无论你研究前端工程、分布式后端、算法模型还是建筑美学，这里都是你沉淀长文的数字档案馆。</p>',
    cover: '',
    tags: ['FEATURED ARTICLE', 'EDITORIAL', 'MANIFESTO'],
    categoryName: 'nodejs',
    viewCount: 25119,
    readTime: 9,
    daysAgo: 1,
    likerUsernames: [
      'chen_mo',
      'lin_youyou',
      'su_ran',
      'zhou_ye',
      'lu_xing',
      'gu_qing',
      'shen_zhou',
      'tang_wan',
      'xu_che',
    ],
    collectorUsernames: ['chen_mo', 'lin_youyou', 'zhou_ye', 'lu_xing'],
    comments: [
      {
        authorUsername: 'lin_youyou',
        content:
          '完全赞同。字体的结构力量不仅来自字重，也来自它在网格边框中被分配的空间与停顿。',
        hoursAgo: 22,
        likerUsernames: ['wuyan_author', 'zhou_ye', 'gu_qing'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'lin_youyou',
            content: '感谢幽幽在排版细节上的启发，黑白二元对比让文字真正成为了界面的唯一主角。',
            hoursAfterRoot: 2,
            likerUsernames: ['lin_youyou'],
          },
        ],
      },
      {
        authorUsername: 'shen_zhou',
        content: '黑即是黑，白即是白。这种不妥协的工程美学太对胃口了！',
        hoursAgo: 16,
        likerUsernames: ['wuyan_author', 'lu_xing', 'jiang_he'],
      },
      {
        authorUsername: 'xu_che',
        content: '从后端接口设计到前端视觉呈现高度统一，没有一丝多余的装饰，致敬！',
        hoursAgo: 9,
        likerUsernames: ['wuyan_author', 'chen_mo'],
      },
    ],
  },
  {
    title: '机械打字机的回响：物理反馈与思维同步',
    authorUsername: 'wuyan_author',
    summary:
      '触觉与思维的同步。为什么我们需要这种沉重的物理反馈？在无纸化的浪潮中，我们寻找那些被遗忘的实体颗粒感。',
    content_html:
      '<h2>敲击的重量感</h2><p>每一次击键都在纸面上留下不可逆的墨迹，这种不可撤销性迫使写作者在落笔前完成严密的思考。</p><h2>数字工具的克制美学</h2><p>我们在编辑器中保留了最纯粹的键盘快捷键与大纲折叠体验，让数字写作重获机械时代的专注度。</p>',
    cover: '',
    tags: ['RETRO', 'TECH', 'SYSTEM'],
    categoryName: 'nodejs',
    viewCount: 21005,
    readTime: 15,
    daysAgo: 0,
    likerUsernames: [
      'shen_zhou',
      'chen_mo',
      'lu_xing',
      'jiang_he',
      'gu_qing',
      'xu_che',
      'zhou_ye',
    ],
    collectorUsernames: ['shen_zhou', 'jiang_he'],
    comments: [
      {
        authorUsername: 'shen_zhou',
        content:
          '段落轴配无刻键帽用户深有共鸣！清脆的段落反馈真的能让写代码和写长文时的呼吸节奏慢下来。',
        hoursAgo: 10,
        likerUsernames: ['wuyan_author', 'lu_xing', 'jiang_he'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'shen_zhou',
            content: '物理反馈带来的确认感，是纯触摸屏永远无法替代的。',
            hoursAfterRoot: 1,
            likerUsernames: ['shen_zhou'],
          },
        ],
      },
      {
        authorUsername: 'jiang_he',
        content: '编辑器里的实时目录同步和快捷键体验非常顺手，完全不需要离开键盘。',
        hoursAgo: 6,
        likerUsernames: ['wuyan_author', 'lu_xing'],
      },
    ],
  },
  {
    title: '离线优先：重新设计我们的数字记忆与本地存储架构',
    authorUsername: 'chen_mo',
    summary:
      '云端同步并非唯一答案。探索如何通过本地优先（Local-First）状态管理与增量快照机制，构建永不丢失的创作工作流。',
    content_html:
      '<h2>为什么需要本地优先</h2><p>网络抖动或服务端重启都不应打断创作心流。通过将草稿快照实时持久化至本地存储并与服务端幂等同步，创作者可以随时随地无缝恢复上下文。</p><h2>CRDT 与增量快照权衡</h2><p>对于单人深度长文写作场景，确定性的时间戳快照与结构化 JSON 树往往比复杂的分布式协同算法更可靠、更易调试。</p>',
    cover: '',
    tags: ['SYSTEM', 'ARCHITECTURE', 'NODEJS'],
    categoryName: 'nodejs',
    viewCount: 19450,
    readTime: 11,
    daysAgo: 2,
    likerUsernames: [
      'wuyan_author',
      'lu_xing',
      'xu_che',
      'shen_zhou',
      'su_ran',
      'gu_qing',
      'jiang_he',
    ],
    collectorUsernames: ['wuyan_author', 'lu_xing', 'xu_che'],
    comments: [
      {
        authorUsername: 'wuyan_author',
        content:
          '关于单人长文场景下“确定性快照优于重型 CRDT”的判断非常务实，工程上少踩很多边界合并的坑。',
        hoursAgo: 38,
        likerUsernames: ['chen_mo', 'lu_xing', 'xu_che'],
        replies: [
          {
            authorUsername: 'chen_mo',
            replyToUsername: 'wuyan_author',
            content:
              '是的，先把本地草稿恢复与多端最终一致性做扎实，比过早引入复杂协同协议重要得多。',
            hoursAfterRoot: 2,
            likerUsernames: ['wuyan_author', 'shen_zhou'],
          },
        ],
      },
      {
        authorUsername: 'lu_xing',
        content:
          '前端结合 Tiptap JSON 快照与 IndexedDB 缓存后，断网刷新也能毫秒级恢复编辑状态。',
        hoursAgo: 24,
        likerUsernames: ['chen_mo', 'wuyan_author'],
      },
    ],
  },
  {
    title: '注意力机制的几何解释：从高维流形到语义稀疏性',
    authorUsername: 'su_ran',
    summary:
      '跳出黑盒调参视角，从高维空间投影与稀疏注意力矩阵的几何结构出发，重新理解自然语言模型如何捕捉长距离逻辑依赖。',
    content_html:
      '<h2>注意力权重的稀疏本质</h2><p>在长文本序列中，真正决定语义走向的往往只是极少数关键锚点词。高维特征空间中的正交投影揭示了语义聚类的几何规律。</p><h2>长上下文窗口的信噪比挑战</h2><p>无论是神经网络还是人类阅读，当上下文无限拉长而缺乏层级结构时，注意力都会不可避免地被噪声稀释。</p>',
    cover: '',
    tags: ['NLP', 'DEEP LEARNING', 'ALGORITHM'],
    categoryName: 'nlp',
    viewCount: 17820,
    readTime: 14,
    daysAgo: 4,
    likerUsernames: [
      'wuyan_author',
      'chen_mo',
      'bai_lu',
      'xu_che',
      'lu_xing',
      'shen_zhou',
    ],
    collectorUsernames: ['wuyan_author', 'chen_mo', 'bai_lu'],
    comments: [
      {
        authorUsername: 'bai_lu',
        content:
          '最后一段把 Transformer 的注意力稀释和人类长文阅读的认知负荷联系起来，视角太妙了！章节标题其实就是人类阅读时的显式稀疏锚点。',
        hoursAgo: 70,
        likerUsernames: ['su_ran', 'wuyan_author', 'chen_mo'],
        replies: [
          {
            authorUsername: 'su_ran',
            replyToUsername: 'bai_lu',
            content:
              '完全正确！良好的排版和二级标题就是在帮大脑做 Hierarchical Attention。',
            hoursAfterRoot: 4,
            likerUsernames: ['bai_lu', 'wuyan_author'],
          },
        ],
      },
      {
        authorUsername: 'xu_che',
        content: '推导非常清晰，对理解长文本推理时的 KV Cache 压缩很有启发。',
        hoursAgo: 45,
        likerUsernames: ['su_ran'],
      },
    ],
  },
  {
    title: '清水混凝土与 4px 边框：粗野主义在数字界面的转译',
    authorUsername: 'zhou_ye',
    summary:
      '当建筑界的 Brutalism 遇上现代 Web 前端，为何裸露的网格线、零圆角与高反差黑白配比能够带来前所未有的视觉诚实感？',
    content_html:
      '<h2>诚实的材料学</h2><p>勒·柯布西耶将粗野主义称为 béton brut（原始混凝土）。在数字屏幕中，我们的原始材料就是像素、盒模型（Box Model）与字体轮廓。</p><h2>拒绝虚假的纵深</h2><p>投影与磨砂玻璃试图在二维平面上伪造三维物理空间，而野兽派网页设计坦然承认屏幕的平面属性，用粗重果断的线条直接划分功能疆域。</p>',
    cover: '',
    tags: ['BRUTALISM', 'ARCHITECTURE', 'DESIGN'],
    categoryName: 'vue',
    viewCount: 15640,
    readTime: 9,
    daysAgo: 7,
    likerUsernames: [
      'wuyan_author',
      'lin_youyou',
      'tang_wan',
      'lu_xing',
      'jiang_he',
      'gu_qing',
    ],
    collectorUsernames: ['wuyan_author', 'lin_youyou', 'tang_wan'],
    comments: [
      {
        authorUsername: 'lin_youyou',
        content:
          '“坦然承认屏幕的平面属性”这句话可以直接写进设计规范第一章了！放弃伪 3D 阴影后，版面的构图力量感瞬间出来了。',
        hoursAgo: 130,
        likerUsernames: ['zhou_ye', 'wuyan_author', 'tang_wan'],
      },
      {
        authorUsername: 'wuyan_author',
        content:
          '读完这篇更能理解为什么直角边框越看越耐看——因为它不试图讨好眼球，而是服务于内容结构。',
        hoursAgo: 110,
        likerUsernames: ['zhou_ye', 'lin_youyou'],
        replies: [
          {
            authorUsername: 'zhou_ye',
            replyToUsername: 'wuyan_author',
            content: '结构即装饰，耐看的设计往往都是克制的设计。',
            hoursAfterRoot: 6,
            likerUsernames: ['wuyan_author'],
          },
        ],
      },
    ],
  },
  {
    title: 'Vue 3 响应式细粒度追踪与富文本编辑器的状态同步实践',
    authorUsername: 'lu_xing',
    summary:
      '在复杂富文本编辑器场景中，如何避免全量文档树序列化带来的帧率抖动？本文拆解 Proxy 依赖收集边界与非受控视图同步策略。',
    content_html:
      '<h2>编辑器高频输入的性能瓶颈</h2><p>当文档超过万字且包含大量代码块与多级标题时，每一次击键若触发深层响应式遍历，必然导致输入延迟。</p><h2>ShallowRef 与增量快照分离</h2><p>将编辑器实例与大体积 AST 树置于浅层引用中，仅对目录树提取、字数统计与脏检查标志维持细粒度信号触发，可稳定保持 60fps 输入体验。</p>',
    cover: '',
    tags: ['VUE', 'FRONTEND', 'PERFORMANCE'],
    categoryName: 'vue',
    viewCount: 14280,
    readTime: 10,
    daysAgo: 8,
    likerUsernames: [
      'wuyan_author',
      'chen_mo',
      'shen_zhou',
      'xu_che',
      'jiang_he',
    ],
    collectorUsernames: ['wuyan_author', 'chen_mo', 'shen_zhou'],
    comments: [
      {
        authorUsername: 'shen_zhou',
        content:
          'ShallowRef 隔离重型实例真的是 Vue 3 性能优化的黄金法则，编辑器和大画布场景必用。',
        hoursAgo: 150,
        likerUsernames: ['lu_xing', 'wuyan_author'],
      },
      {
        authorUsername: 'wuyan_author',
        content:
          '目录大纲的增量提取思路非常清晰，滚动联动时加上 CSS.escape 和平滑定位体验很稳。',
        hoursAgo: 125,
        likerUsernames: ['lu_xing', 'chen_mo'],
        replies: [
          {
            authorUsername: 'lu_xing',
            replyToUsername: 'wuyan_author',
            content: '是的，大纲定位把 DOM 读取控制在节流周期内，长文预览滚动会非常跟手。',
            hoursAfterRoot: 3,
            likerUsernames: ['wuyan_author'],
          },
        ],
      },
    ],
  },
  {
    title: '高并发读写分离下的消息计数与未读状态一致性设计',
    authorUsername: 'wuyan_author',
    summary:
      '在社区通知与互动回声场景中，如何兼顾未读角标的毫秒级响应与数据库持久化的准确一致？本文分享缓存降级与幂等校准方案。',
    content_html:
      '<h2>未读角标的准确性陷阱</h2><p>单纯依赖缓存自增容易在过期或异常重启后产生漂移；单纯依赖每次全表聚合又会放大读取延迟。</p><h2>读写闭环与自动校准</h2><p>在标记已读、批量已读与归档删除时同步回写实际未读数，并在缓存未命中时优雅回退至索引计数，既保证了性能也杜绝了幽灵红点。</p>',
    cover: '',
    tags: ['BACKEND', 'PYTHON', 'ARCHITECTURE'],
    categoryName: 'python',
    viewCount: 12890,
    readTime: 8,
    daysAgo: 11,
    likerUsernames: ['chen_mo', 'xu_che', 'lu_xing', 'su_ran', 'shen_zhou'],
    collectorUsernames: ['chen_mo', 'xu_che'],
    comments: [
      {
        authorUsername: 'xu_che',
        content:
          '非常扎实的工程实践！幽灵未读红点是很多社区系统的老大难问题，读写闭环直接返回最新 unreadCount 是最稳妥的做法。',
        hoursAgo: 210,
        likerUsernames: ['wuyan_author', 'chen_mo'],
        replies: [
          {
            authorUsername: 'wuyan_author',
            replyToUsername: 'xu_che',
            content: '没错，接口响应里直接带上权威的 unreadCount，前端 Store 就不需要靠猜测去加减了。',
            hoursAfterRoot: 4,
            likerUsernames: ['xu_che'],
          },
        ],
      },
      {
        authorUsername: 'chen_mo',
        content: '在无外部 Redis 时自动回退到进程内缓存 + MongoDB 索引计数，容灾体验很好。',
        hoursAgo: 190,
        likerUsernames: ['wuyan_author', 'xu_che'],
      },
    ],
  },
  {
    title: '视觉分割中的边界锐度：从边缘检测到高对比度特征图',
    authorUsername: 'wuyan_author',
    summary:
      '在图像分割任务中，模糊的过渡带往往是误判的来源。本文探讨如何通过边界感知损失函数提升分割掩码的几何锐度。',
    content_html:
      '<h2>边界模糊的成因</h2><p>多层下采样与双线性插值在扩大感受野的同时，往往抹平了高频几何边缘。</p><h2>显式边界监督</h2><p>引入高对比度边缘梯度分支与形态学约束后，模型在建筑立面与文档版面分割中展现出了刀锋般的边界还原能力。</p>',
    cover: '',
    tags: ['DEEP LEARNING', 'VISION', 'ALGORITHM'],
    categoryName: '分割',
    viewCount: 11340,
    readTime: 9,
    daysAgo: 13,
    likerUsernames: ['su_ran', 'bai_lu', 'jiang_he', 'zhou_ye'],
    collectorUsernames: ['su_ran', 'jiang_he'],
    comments: [
      {
        authorUsername: 'su_ran',
        content:
          '建筑立面与文档版面分割那组实验很有意思，高频几何边缘确实需要专门的梯度损失来约束。',
        hoursAgo: 260,
        likerUsernames: ['wuyan_author', 'jiang_he'],
      },
      {
        authorUsername: 'jiang_he',
        content: '把边缘检测结果直接转成二值化黑白掩码，视觉效果居然和无言的 UI 风格一脉相承。',
        hoursAgo: 240,
        likerUsernames: ['wuyan_author', 'su_ran'],
      },
    ],
  },
]

const followPairs: Array<[string, string, number]> = [
  // 9 users follow wuyan_author across the last 14 days
  ['chen_mo', 'wuyan_author', 12],
  ['lin_youyou', 'wuyan_author', 10],
  ['su_ran', 'wuyan_author', 9],
  ['zhou_ye', 'wuyan_author', 7],
  ['lu_xing', 'wuyan_author', 5],
  ['gu_qing', 'wuyan_author', 4],
  ['shen_zhou', 'wuyan_author', 2],
  ['tang_wan', 'wuyan_author', 1],
  ['xu_che', 'wuyan_author', 0],

  // wuyan_author follows several creators
  ['wuyan_author', 'chen_mo', 11],
  ['wuyan_author', 'lin_youyou', 8],
  ['wuyan_author', 'su_ran', 6],
  ['wuyan_author', 'zhou_ye', 4],
  ['wuyan_author', 'lu_xing', 2],

  // Cross-follows among creators
  ['lin_youyou', 'zhou_ye', 9],
  ['zhou_ye', 'lin_youyou', 8],
  ['tang_wan', 'lin_youyou', 6],
  ['tang_wan', 'zhou_ye', 5],
  ['gu_qing', 'lin_youyou', 4],
  ['xu_che', 'chen_mo', 7],
  ['shen_zhou', 'chen_mo', 6],
  ['lu_xing', 'chen_mo', 5],
  ['shen_zhou', 'lu_xing', 4],
  ['jiang_he', 'lu_xing', 3],
  ['bai_lu', 'su_ran', 6],
  ['chen_mo', 'su_ran', 5],
]

async function synchronizeAllCounts() {
  const [users, posts, comments, categories] = await Promise.all([
    User.find().select('_id').lean(),
    Post.find().select('_id author category visibility').lean(),
    Comment.find().select('_id').lean(),
    Category.find().select('_id').lean(),
  ])

  for (const comment of comments) {
    const commentLikes = await Like.countDocuments({
      target: comment._id,
      targetType: 'comment',
    })
    await Comment.updateOne(
      { _id: comment._id },
      { $set: { likeCount: commentLikes } }
    )
  }

  for (const post of posts) {
    const [postLikes, postComments] = await Promise.all([
      Like.countDocuments({ target: post._id, targetType: 'post' }),
      Comment.countDocuments({ post: post._id, isDeleted: false }),
    ])
    await Post.updateOne(
      { _id: post._id },
      { $set: { likeCount: postLikes, commentCount: postComments } }
    )
  }

  for (const category of categories) {
    const count = await Post.countDocuments({
      category: category._id,
      visibility: 'public',
    })
    await Category.updateOne(
      { _id: category._id },
      { $set: { postCount: count } }
    )
  }

  for (const user of users) {
    const [postsCount, followersCount, followingCount, userPosts] =
      await Promise.all([
        Post.countDocuments({ author: user._id, visibility: 'public' }),
        Follow.countDocuments({ following: user._id }),
        Follow.countDocuments({ follower: user._id }),
        Post.find({ author: user._id }).select('likeCount').lean(),
      ])
    const totalLikes = userPosts.reduce(
      (sum, item) => sum + (item.likeCount ?? 0),
      0
    )
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          postsCount,
          followersCount,
          followingCount,
          totalLikes,
        },
      }
    )
  }
}

async function seedInitialDataIfNeeded() {
  try {
    // 1. Seed Categories
    const categoryCount = await Category.countDocuments()
    if (categoryCount === 0) {
      async function createCategory(
        data: CategorySeed,
        parentId: string | null,
        order: number
      ) {
        const doc = await Category.create({
          name: data.name,
          ...(data.slug ? { slug: data.slug } : {}),
          description: data.description || '',
          parent: parentId,
          order,
          postCount: 0,
        })
        if (data.children) {
          for (let i = 0; i < data.children.length; i++) {
            await createCategory(data.children[i], String(doc._id), i)
          }
        }
      }
      for (let i = 0; i < defaultCategories.length; i++) {
        await createCategory(defaultCategories[i], null, i)
      }
      logger.info('Seeded default category tree')
    }

    const categories = await Category.find().lean()
    const categoryByName = new Map(categories.map((cat) => [cat.name, cat._id]))

    // 2. Seed All Users (12 realistic users)
    const passwordHash = await bcrypt.hash('123456aA', 12)
    const userByUsername = new Map<string, Types.ObjectId>()

    for (const u of seedUsers) {
      let userDoc = await User.findOne({
        $or: [{ email: u.email }, { username: u.username }],
      })
      if (!userDoc) {
        userDoc = await User.create({
          username: u.username,
          email: u.email,
          passwordHash,
          nickname: u.nickname,
          avatar: u.avatar,
          bio: u.bio,
          emailVerified: true,
        })
      } else {
        let changed = false
        if (!userDoc.avatar) {
          userDoc.avatar = u.avatar
          changed = true
        }
        if (!userDoc.bio) {
          userDoc.bio = u.bio
          changed = true
        }
        if (!userDoc.nickname) {
          userDoc.nickname = u.nickname
          changed = true
        }
        if (changed) {
          await userDoc.save()
        }
      }
      userByUsername.set(u.username, userDoc._id as Types.ObjectId)
    }

    // 3. Seed Posts, Real Likes, Real Comments & Replies, Collections, ViewLogs
    const nowMs = Date.now()
    const hourMs = 3600 * 1000
    const dayMs = 24 * hourMs

    const postByTitle = new Map<string, Types.ObjectId>()

    for (const item of seedPosts) {
      const authorId =
        userByUsername.get(item.authorUsername) ??
        userByUsername.get('wuyan_author')!
      const categoryId = categoryByName.get(item.categoryName) ?? null
      const createdDate = new Date(nowMs - item.daysAgo * dayMs)

      let postDoc = await Post.findOne({ title: item.title })
      if (!postDoc) {
        postDoc = await Post.create({
          author: authorId,
          title: item.title,
          summary: item.summary,
          content_html: item.content_html,
          content_json: '',
          cover: item.cover,
          tags: item.tags,
          category: categoryId,
          visibility: 'public',
          viewCount: item.viewCount,
          likeCount: item.likerUsernames.length,
          commentCount: 0,
          readTime: item.readTime,
          createdAt: createdDate,
          updatedAt: createdDate,
        })
        await Post.collection.updateOne(
          { _id: postDoc._id },
          {
            $set: {
              publishedAt: createdDate,
              createdAt: createdDate,
              updatedAt: createdDate,
            },
          }
        )
      } else {
        await Post.collection.updateOne(
          { _id: postDoc._id },
          {
            $set: {
              author: authorId,
              category: categoryId,
              summary: item.summary,
              content_html: item.content_html,
              tags: item.tags,
              readTime: item.readTime,
              publishedAt: createdDate,
              createdAt: createdDate,
              updatedAt: createdDate,
            },
          }
        )
      }

      const postId = postDoc._id as Types.ObjectId
      postByTitle.set(item.title, postId)

      // Seed real Post Likes
      for (const likerUsername of item.likerUsernames) {
        const likerId = userByUsername.get(likerUsername)
        if (!likerId) continue
        const likeDate = new Date(
          createdDate.getTime() + Math.min(item.daysAgo * dayMs, 6 * hourMs)
        )
        await Like.collection.updateOne(
          { user: likerId, target: postId, targetType: 'post' },
          {
            $setOnInsert: {
              user: likerId,
              target: postId,
              targetType: 'post',
              createdAt: likeDate,
              updatedAt: likeDate,
            },
          },
          { upsert: true }
        )
      }

      // Seed real Post Collections (Bookmarks)
      for (const collectorUsername of item.collectorUsernames) {
        const collectorId = userByUsername.get(collectorUsername)
        if (!collectorId) continue
        const collectDate = new Date(createdDate.getTime() + 2 * hourMs)
        await Collection.collection.updateOne(
          { user: collectorId, post: postId },
          {
            $setOnInsert: {
              user: collectorId,
              post: postId,
              createdAt: collectDate,
              updatedAt: collectDate,
            },
          },
          { upsert: true }
        )
      }

      // Seed real Comments & Replies for this post if it has no comments yet
      const existingCommentsForPost = await Comment.countDocuments({
        post: postId,
      })
      if (existingCommentsForPost === 0 && item.comments.length > 0) {
        for (const thread of item.comments) {
          const commentAuthorId = userByUsername.get(thread.authorUsername)
          if (!commentAuthorId) continue
          const rootDate = new Date(nowMs - thread.hoursAgo * hourMs)

          const rootComment = await Comment.create({
            post: postId,
            author: commentAuthorId,
            parent: null,
            replyTo: null,
            content: thread.content,
            likeCount: thread.likerUsernames.length,
            isDeleted: false,
            createdAt: rootDate,
            updatedAt: rootDate,
          })
          await Comment.collection.updateOne(
            { _id: rootComment._id },
            { $set: { createdAt: rootDate, updatedAt: rootDate } }
          )

          for (const likerUsername of thread.likerUsernames) {
            const likerId = userByUsername.get(likerUsername)
            if (!likerId) continue
            await Like.collection.updateOne(
              {
                user: likerId,
                target: rootComment._id,
                targetType: 'comment',
              },
              {
                $setOnInsert: {
                  user: likerId,
                  target: rootComment._id,
                  targetType: 'comment',
                  createdAt: rootDate,
                  updatedAt: rootDate,
                },
              },
              { upsert: true }
            )
          }

          if (thread.replies?.length) {
            for (const reply of thread.replies) {
              const replyAuthorId = userByUsername.get(reply.authorUsername)
              const replyToUserId = userByUsername.get(reply.replyToUsername)
              if (!replyAuthorId) continue
              const replyDate = new Date(
                rootDate.getTime() + reply.hoursAfterRoot * hourMs
              )

              const replyDoc = await Comment.create({
                post: postId,
                author: replyAuthorId,
                parent: rootComment._id,
                replyTo: replyToUserId ?? null,
                content: reply.content,
                likeCount: reply.likerUsernames.length,
                isDeleted: false,
                createdAt: replyDate,
                updatedAt: replyDate,
              })
              await Comment.collection.updateOne(
                { _id: replyDoc._id },
                { $set: { createdAt: replyDate, updatedAt: replyDate } }
              )

              for (const likerUsername of reply.likerUsernames) {
                const likerId = userByUsername.get(likerUsername)
                if (!likerId) continue
                await Like.collection.updateOne(
                  {
                    user: likerId,
                    target: replyDoc._id,
                    targetType: 'comment',
                  },
                  {
                    $setOnInsert: {
                      user: likerId,
                      target: replyDoc._id,
                      targetType: 'comment',
                      createdAt: replyDate,
                      updatedAt: replyDate,
                    },
                  },
                  { upsert: true }
                )
              }
            }
          }
        }
      }

      // Seed real ViewLogs for analytics & recent viewed stats
      const existingViewsForPost = await ViewLog.countDocuments({ post: postId })
      if (existingViewsForPost === 0) {
        const viewLogsToInsert: Array<{ post: Types.ObjectId; createdAt: Date }> =
          []
        const logsCount = Math.max(4, Math.min(18, Math.round(item.viewCount / 4500)))
        for (let v = 0; v < logsCount; v++) {
          const offsetHours = (v * 7) % Math.max(12, (item.daysAgo + 1) * 24)
          viewLogsToInsert.push({
            post: postId,
            createdAt: new Date(nowMs - offsetHours * hourMs),
          })
        }
        await ViewLog.insertMany(viewLogsToInsert)
      }
    }

    // 4. Seed Real Follows
    for (const [followerUsername, followingUsername, daysAgo] of followPairs) {
      const followerId = userByUsername.get(followerUsername)
      const followingId = userByUsername.get(followingUsername)
      if (!followerId || !followingId) continue
      const followDate = new Date(nowMs - daysAgo * dayMs - 3 * hourMs)
      await Follow.collection.updateOne(
        { follower: followerId, following: followingId },
        {
          $setOnInsert: {
            follower: followerId,
            following: followingId,
            createdAt: followDate,
            updatedAt: followDate,
          },
        },
        { upsert: true }
      )
    }

    // 5. Seed Real Relational Notifications for wuyan_author
    const wuyanId = userByUsername.get('wuyan_author')
    if (wuyanId) {
      const existingNotifCount = await Notification.countDocuments({
        receiver: wuyanId,
      })
      if (existingNotifCount < 10) {
        await Notification.deleteMany({ receiver: wuyanId })

        const postSilenceId = postByTitle.get(
          '数字时代的沉默：为何我们失去了深度交流的能力'
        )
        const postArchId = postByTitle.get('消解：现代建筑中的留白哲学')
        const postAlgoId = postByTitle.get('算法时代的个人书写')
        const postManifestoId = postByTitle.get(
          '2024 年度无言宣言：文字是唯一的武器'
        )
        const postTypewriterId = postByTitle.get(
          '机械打字机的回响：物理反馈与思维同步'
        )

        await Notification.insertMany([
          {
            receiver: wuyanId,
            sender: userByUsername.get('chen_mo') ?? null,
            type: 'comment',
            category: 'comments',
            code: 'COMMENT_01',
            title: '陈默 评论了《算法时代的个人书写》',
            content:
              '“低频”不只是发布节奏，更是一种拒绝被推荐流时间规训的主动选择。期待继续展开这个方向。',
            target: postAlgoId ?? null,
            targetType: 'post',
            isRead: false,
            actions: [
              { id: 'view-thread', label: '查看讨论', primary: true },
              { id: 'ignore', label: '忽略' },
            ],
            createdAt: new Date(nowMs - 2 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('lin_youyou') ?? null,
            type: 'comment',
            category: 'comments',
            code: 'COMMENT_02',
            title: '林幽幽 评论了《2024 年度无言宣言：文字是唯一的武器》',
            content:
              '完全赞同。字体的结构力量不仅来自字重，也来自它在网格边框中被分配的空间与停顿。',
            target: postManifestoId ?? null,
            targetType: 'post',
            isRead: false,
            actions: [
              { id: 'view-thread', label: '查看讨论', primary: true },
              { id: 'ignore', label: '忽略' },
            ],
            createdAt: new Date(nowMs - 5 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('zhou_ye') ?? null,
            type: 'comment',
            category: 'comments',
            code: 'COMMENT_03',
            title: '周野 评论了《消解：现代建筑中的留白哲学》',
            content:
              '从路易·康到安藤忠雄，混凝土的留白从来不是冷漠，而是把结构力学的诚实直接呈现在观者面前。',
            target: postArchId ?? null,
            targetType: 'post',
            isRead: true,
            actions: [{ id: 'view-thread', label: '查看讨论', primary: true }],
            createdAt: new Date(nowMs - 2 * dayMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('shen_zhou') ?? null,
            type: 'comment',
            category: 'comments',
            code: 'COMMENT_04',
            title: '沈舟 评论了《机械打字机的回响：物理反馈与思维同步》',
            content:
              '段落轴配无刻键帽用户深有共鸣！清脆的段落反馈真的能让写代码和写长文时的呼吸节奏慢下来。',
            target: postTypewriterId ?? null,
            targetType: 'post',
            isRead: false,
            actions: [
              { id: 'view-thread', label: '查看讨论', primary: true },
              { id: 'ignore', label: '忽略' },
            ],
            createdAt: new Date(nowMs - 8 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('su_ran') ?? null,
            type: 'like',
            category: 'private',
            code: 'LIKE_01',
            title: '苏然 与另外 11 位创作者赞赏了《数字时代的沉默》',
            content:
              '苏然、陈默、林幽幽等 12 位读者对《数字时代的沉默：为何我们失去了深度交流的能力》表示了赞同并加入精选收藏。',
            target: postSilenceId ?? null,
            targetType: 'post',
            isRead: false,
            actions: [
              { id: 'details', label: '查看文章', primary: true },
              { id: 'ignore', label: '归档' },
            ],
            createdAt: new Date(nowMs - 4 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('xu_che') ?? null,
            type: 'follow',
            category: 'private',
            code: 'FOLLOW_01',
            title: '许澈 与 唐晚 关注了你的作者空间',
            content:
              '后端基础设施工程师 @xu_che 与视觉艺术策展人 @tang_wan 关注了你，你的当前总关注者已达 9 人。',
            target: null,
            targetType: null,
            isRead: true,
            actions: [{ id: 'reply', label: '标记已阅', primary: true }],
            createdAt: new Date(nowMs - 1 * dayMs - 4 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: userByUsername.get('gu_qing') ?? null,
            type: 'like',
            category: 'private',
            code: 'READER',
            title: '顾清 收藏并赞赏了《算法时代的个人书写》',
            content:
              '独立出版人 @gu_qing 将你的文章收录至慢速阅读书单，并留下了评论互动。',
            target: postAlgoId ?? null,
            targetType: 'post',
            isRead: true,
            actions: [{ id: 'details', label: '查看文章', primary: true }],
            createdAt: new Date(nowMs - 3 * dayMs),
          },
          {
            receiver: wuyanId,
            sender: null,
            type: 'system',
            category: 'system',
            code: 'SYSTEM_01',
            title: '作品《数字时代的沉默：为何我们失去了深度交流的能力》登顶热度榜 TOP 01',
            content:
              '该文章已累计获得 12 位实名创作者点赞、7 条深度评论与 5 次专题收藏，当前位列全站实时热度榜首位。',
            target: postSilenceId ?? null,
            targetType: 'post',
            isRead: false,
            actions: [
              { id: 'details', label: '查看详情', primary: true },
              { id: 'ignore', label: '忽略' },
            ],
            createdAt: new Date(nowMs - 1 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: null,
            type: 'system',
            category: 'system',
            code: 'UPDATE',
            title: '无言 V3.0 “野兽派”网格与 Bricolage 字体系统已全面启用',
            content:
              '社区已完成纯平面高对比度视觉升级：全面同步真实互动计数、多级嵌套评论树与创作者空间数据。',
            target: null,
            targetType: null,
            isRead: true,
            actions: [{ id: 'view-update', label: '已知悉', primary: true }],
            createdAt: new Date(nowMs - 2 * dayMs - 3 * hourMs),
          },
          {
            receiver: wuyanId,
            sender: null,
            type: 'system',
            category: 'system',
            code: 'SECURITY',
            title: '账号安全巡检与多端会话核验正常',
            content:
              '系统已完成本周令牌与设备安全核验，当前登录态与刷新队列运行正常。',
            target: null,
            targetType: null,
            isRead: true,
            actions: [{ id: 'security', label: '安全设置', primary: true }],
            createdAt: new Date(nowMs - 4 * dayMs),
          },
        ])
      }
    }

    // 6. Synchronize all relational counts across Posts, Comments, Users, Categories
    await synchronizeAllCounts()
    logger.info(
      'Synchronized relational seed data (12 users, 12 posts, real likes, nested comments, follows, collections, viewLogs, notifications)'
    )
  } catch (error) {
    logger.warn('Failed to seed initial data', { error })
  }
}

export async function connectDB() {
  if (connected) return

  if (process.env.MONGO_URI) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 })
      connected = true
      logger.info('External MongoDB connected')
      await seedInitialDataIfNeeded()
      return
    } catch (error) {
      logger.warn(
        'External MongoDB connection failed, starting embedded MongoDB...',
        { error }
      )
    }
  }

  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    const dbPath = path.resolve(process.cwd(), '.mongo-data')
    fs.mkdirSync(dbPath, { recursive: true })
    const mongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: 'wiredTiger',
      },
    })
    const uri = mongod.getUri('blog_v2')
    await mongoose.connect(uri)
    connected = true
    logger.info(`Embedded MongoDB connected at ${uri}`)
    await seedInitialDataIfNeeded()
  } catch (error) {
    logger.error('MongoDB initialization error', { error })
    throw error
  }
}
