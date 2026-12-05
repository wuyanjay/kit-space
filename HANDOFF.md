# 项目交接说明

> 最后更新：2026-08-11
>
> 项目目录：`C:\Users\wuyan\Desktop\练习代码\2026_7_30_wuyan`
>
> 当前分支：`main`
>
> 最近提交：`e5264e7 finish auth`

## 1. 接手前必读

开始修改前请依次阅读：

1. `AGENTS.md`：目录结构、Vue/TypeScript、Store、Service、组件和验证规范。
2. `DESIGN.md`：颜色、字体、间距、直角边框、布局与交互的唯一设计依据。
3. 本文档：当前已实现功能、关键技术方案、工作区状态和后续建议。

必须继续遵守以下约束：

- 技术栈为 Vue 3、TypeScript、Vue Router、Pinia、Vite 和 Tailwind CSS。
- `.vue` 文件统一使用 `<script setup lang="ts">`，不使用 Options API，也不要显式使用 `any`。
- 网络请求调用链必须保持为 `.vue -> Pinia Action -> Service`。
- 公共组件必须通过组件目录的 `index.ts` 导入。
- 项目采用纯平面、直角、粗边框的黑白视觉风格，不要自行添加圆角、渐变或阴影。
- 修改代码后执行 `npm run build`，并尽量通过浏览器验证关键交互。

## 2. 当前工作区状态（重要）

当前工作区不是干净状态。认证后的作品管理、编辑器、预览、评论以及多个公共组件仍包含未提交修改和未跟踪文件。这些都是当前功能实现的一部分，接手时不要执行 `git reset --hard`、不要清理未跟踪目录，也不要覆盖用户已有改动。

当前主要变更包括：

- 已修改：`src/App.vue`、`src/main.ts`、`src/router/index.ts`、`src/style.css`、Works 页面、Post Service、依赖配置等。
- 已新增但尚未跟踪：
  - `src/components/BaseConfirmDialog/`
  - `src/components/BaseDropdown/`
  - `src/components/PostEditor/`
  - `src/components/PostRenderer/`
  - `src/components/ToastHost/`
  - `src/directives/`
  - `src/pages/Post/`
  - `src/pages/PreviewPost/`
  - `src/services/Category/`
  - `src/services/Comment/`
  - `src/stores/PostStore.ts`
  - `src/utils/`
- 原 Works 私有下拉组件 `src/pages/Works/cpns/WorkDropdown.vue` 已删除，功能由公共 `BaseDropdown` 接管。

检查实际功能时要同时查看未跟踪文件；只看 `git diff` 会遗漏这些新增实现。

## 3. 本地环境与联调

### 3.1 前端

```bash
npm install
npm run dev -- --host localhost --port 5173
```

联调时必须通过 `http://localhost:5173` 访问，不要使用 `http://127.0.0.1:5173`。后端跨域配置和邮件中的前端链接使用的是 `localhost`。

### 3.2 后端与接口文档

- 后端项目：`E:\Projects\blog_v3\backend`
- 接口文档：`E:\Projects\blog_v3\docs`
- 后端端口：`8848`
- 后端 `.env` 中前端地址：`FRONTEND_URL=http://localhost:5173`

需要真实接口验证时，请先启动后端，再保证前端运行在 5173 端口。

### 3.3 测试账号

```text
email: pctjub_@deepmails.org
password: 123456aA
```

涉及登录态、个人资料、作品列表、发布、点赞和评论的验证应优先使用该账号。

## 4. 路由与认证状态

### 4.1 登录后路由

- `/home`
- `/ranking`
- `/works`
- `/post/:postId?`：新建或编辑博客
- `/previewPost/:postId?`：博客预览
- `/preview-post/:postId?`：预览别名
- `/messages`
- `/setting`

这些页面位于 `AppLayout` 下并受登录守卫保护。

### 4.2 游客路由

- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`
- `/verifyEmail`
- `/verify-email`：邮箱验证别名

路由守卫会先调用 Account Store 的 `initializeAuthenticationAction` 恢复登录状态：

- 未登录访问受保护页面时，跳转到 `/login?redirect=...`。
- 已登录访问游客专用页面时，跳转到 `/home`。

## 5. 已完成的认证与个人资料功能

认证相关功能已按照后端接口文档接入：

- 登录与登录态恢复。
- 注册及注册成功后的邮箱激活提示界面。
- 激活邮件重新发送和 60 秒冷却状态。
- `/verifyEmail?token=...` 邮箱验证页面，包含等待、成功和失败状态；该页面不展示主站顶部栏和侧边栏。
- 忘记密码和重置密码。
- `/setting` 当前用户资料展示与更新。

认证请求继续遵循页面调用 Store、Store 调用 Service 的分层方式。

## 6. `/works` 作品管理

`/works` 已接入当前登录用户的博客数据，主要能力包括：

- 列表视图与表格/卡片视图切换，默认使用列表视图。
- 状态筛选、排序、搜索、收藏和历史记录入口。
- 未选择状态时显示“状态筛选”占位文案，不再把占位项当作下拉选项。
- 列表列宽已调整，作品、日期、阅读、评论和操作列不会互相挤压。
- 每项提供查看、编辑、删除操作。
- 删除博客使用公共 `BaseConfirmDialog`，不再使用浏览器原生 `confirm`。
- 卡片视图封面保持原始彩色，不应用灰度滤镜。
- 卡片点击行为为进入预览页面，而不是直接进入编辑页面。
- 状态与排序菜单使用公共 `BaseDropdown`。

相关入口：

- `src/pages/Works/src/Works.vue`
- `src/pages/Works/cpns/WorkCard.vue`
- `src/stores/WorksStore.ts`
- `src/services/Post/`

## 7. 公共基础设施

### 7.1 `BaseDropdown`

公共直角下拉组件，已用于：

- Works 状态筛选与排序。
- 编辑器代码语言选择。
- 博客设置中的可见性、分类等选择菜单。

选项保持单行展示，并具备 hover、focus、disabled、键盘和滚动处理。

### 7.2 `BaseConfirmDialog`

公共确认框，风格与项目一致。目前用于博客和评论删除确认，支持：

- 标题、说明文案和确认/取消按钮配置。
- 危险操作样式。
- 遮罩、关闭按钮、Esc 与基础焦点处理。
- 黑色半透明背景和白色文字的项目风格。

### 7.3 Toast

Toast 已抽为公共宿主与指令：

- `src/components/ToastHost/`
- `src/directives/`

成功、错误和提示状态统一通过公共能力调用，并会按设定时间自动关闭。

## 8. 博客编辑器

编辑器基于 Tiptap 3，主入口位于 `src/components/PostEditor/`，页面入口为 `src/pages/Post/`。

### 8.1 主要组件

- `PostEditor.vue`：编辑器编排与核心状态。
- `EditorHeader.vue`：返回、标题状态、预览和保存/发布操作。
- `EditorToolbar.vue`：格式工具栏。
- `EditorCanvas.vue`：标题与正文编辑区域。
- `EditorOutline.vue`：文章大纲。
- `EditorSettings.vue`：摘要、分类、标签、封面和可见性。
- `EditorDialogs.vue`：链接、图片、公式等插入对话框。
- `EditorTableControls.vue`：表格上下文操作。
- `ImageNodeView.vue`：图片编辑、对齐、尺寸和注释。
- `CodeBlockNodeView.vue`：代码块语言选择和代码块交互。

### 8.2 已支持的编辑能力

- 撤销、重做和格式刷。
- 粗体、斜体、下划线、删除线和多颜色高亮。
- 正文、一至三级标题和文本对齐。
- 无序列表、有序列表、引用块。
- 行内代码和块级代码。
- 链接、图片、表格、分隔线。
- 行内公式和块级公式，已有公式可双击重新编辑。
- 自动生成并同步文章大纲。
- 草稿保存、发布、恢复上次保存以及本地预览快照。
- 摘要默认保持为空，不再从正文自动生成。

斜体、下划线、删除线、高亮、引用块、行内代码、表格和预览样式已按多轮截图反馈调整。

### 8.3 列表行为

- 有序列表按层级展示为 `1.`、`1.1`、`1.1.1`。
- 修复了手动输入 `1.` 后继续输入/回车时编号不连续的问题。
- 缩进后的标记与上一级有明确层级差异。

相关扩展：

- `extensions/OrderedListContinuation.ts`
- `extensions/TabIndent.ts`

### 8.4 代码块

- 每个代码块拥有独立语言选择菜单。
- 菜单位于代码块内部，悬浮或聚焦代码块时显示，不额外占一行。
- 支持常用语言，包括 Plaintext、JavaScript、TypeScript、HTML、CSS、JSON、Python、C、C++、Java 等。
- 语言定义按需动态加载，避免一次性打包全部 highlight.js 语言。
- 编辑与预览共用代码块视觉样式和高亮主题。
- 行内代码无边框；行内和块级代码均使用较浅背景。
- 已增加自定义括号配色，但语法高亮本身是词法级高亮，并不等同于 IDE 的完整语义分析。
- 已处理代码块内 Enter 偶尔跳出代码块的问题，并保留正常离开空代码块的行为。
- 已支持输入左括号/引号时补全右侧字符：`()`, `[]`, `{}`, `""`, `''`, ````。

相关扩展：

- `extensions/RichCodeBlock.ts`
- `extensions/CodeBlockKeyboard.ts`
- `extensions/CodeBracketHighlighting.ts`
- `extensions/BracketCompletion.ts`

### 8.5 图片

图片能力包括：

- 本地文件或 URL 插入。
- 图片大小调整、左/中/右对齐和自适应宽度。
- 替代文本和图片注释。
- 图片预览、替换、删除与待上传资源管理。
- 图片上下文工具条仅在选中/悬浮时出现。

### 8.6 表格

表格能力包括：

- 插入表格。
- 添加/删除行列。
- 合并/拆分单元格。
- 切换表头和删除表格。
- 单元格与整表尺寸调整。
- 表头深色分隔线。
- 编辑和预览使用统一视觉样式。

## 9. 标题折叠与大纲

Tiptap 没有直接提供“按标题折叠其完整章节”的官方成品扩展，因此当前项目使用自定义 `HeadingFold` 扩展，并在预览渲染器中实现对应逻辑。

当前行为：

- 支持一至三级标题。
- 点击标题折叠按钮时，隐藏当前标题之后、下一个同级或更高级标题之前的所有内容。
- 文本、列表、引用、代码块、表格、公式和图片都应随章节折叠。
- 编辑器和预览页都支持折叠。
- 大纲只激活当前滚动位置对应的一个标题，不再同时高亮多个同级标题。
- 点击大纲项可跳转到对应标题；正文滚动时大纲同步激活并尽量滚到可视区域。

### 9.1 最新图片折叠修复

最后一轮反馈是“标题下图片仍未被折叠”，现已针对编辑器和预览分别修复：

- 编辑器：`ImageNodeView.vue` 读取 Tiptap 节点 decoration 中的 `data-heading-folded` 标记，并将对应图片 NodeView 隐藏。
- 预览：`PostRenderer.vue` 在折叠区间的根节点上添加 `data-heading-folded-hidden="true"`。
- 预览样式使用 `display: none !important`，用于覆盖图片序列化时携带的 `display: block` 行内样式。
- 公共折叠类为 `.wuyan-heading-folded-content`，位于 `src/style.css`。

最近的本地浏览器验证已确认：编辑器中的图片可被隐藏，预览中带有行内 `display:block` 的图片也会被折叠样式覆盖。

相关文件：

- `src/components/PostEditor/extensions/HeadingFold.ts`
- `src/components/PostEditor/cpns/ImageNodeView.vue`
- `src/components/PostEditor/composables/useEditorOutline.ts`
- `src/components/PostRenderer/src/PostRenderer.vue`
- `src/style.css`

## 10. 博客预览、点赞和评论

预览页位于 `src/pages/PreviewPost/`，正文由 `PostRenderer` 统一渲染。

### 10.1 预览来源

- 已保存博客：根据路由中的 `postId` 从后端读取。
- 编辑器临时预览：通过 Post Store 保存正文快照和待上传资源，并带 `source=editor` 进入预览。
- 保存后再次预览时，不应错误显示“未保存版本”提示。

### 10.2 正文与头部

- 预览正文使用与编辑器一致的 `.wuyan-rich-content` 样式。
- 代码高亮、公式、图片、注释、表格、列表和折叠效果保持一致。
- 头部展示作者头像、昵称和用户名；作者信息独立成行。
- 仅当前登录用户为作者且博客确为草稿时展示草稿徽章。
- 已移除不需要的预计阅读时长展示。

### 10.3 大纲与功能区

- 右侧大纲固定显示并独立滚动。
- 大纲激活项随正文滚动同步，点击可跳转。
- 底部功能区包含点赞数和评论数。
- 点赞使用真实接口；点赞后图标变为实心并使用不同颜色。

### 10.4 评论

- 展示评论列表与评论总数。
- 登录用户可发送评论和回复评论。
- 当前用户是评论作者或博客作者时显示删除按钮。
- 删除评论使用公共确认框。
- 已删除评论保留占位文案“该评论已被删除”。

请求相关入口：

- `src/services/Comment/`
- `src/stores/PostStore.ts`

## 11. Post Store 与 Service

`src/stores/PostStore.ts` 目前集中处理：

- 当前博客详情。
- 分类树。
- 评论列表。
- 编辑器预览草稿与本地图片资源。
- 加载、保存、上传进度和错误状态。
- 创建、读取、更新博客。
- 上传正文图片。
- 获取分类。
- 获取、创建、回复和删除评论。
- 点赞/取消点赞。

Service 目录包括：

- `src/services/Post/`
- `src/services/Comment/`
- `src/services/Category/`
- 认证和账户相关 Service。

组件不得绕过 Store 直接调用这些 Service。

## 12. 关键目录速查

```text
src/
├─ components/
│  ├─ BaseConfirmDialog/
│  ├─ BaseDropdown/
│  ├─ PostEditor/
│  ├─ PostRenderer/
│  └─ ToastHost/
├─ directives/
├─ pages/
│  ├─ Post/
│  ├─ PreviewPost/
│  ├─ Works/
│  └─ Setting/
├─ router/
├─ services/
│  ├─ Account/
│  ├─ Authentication/
│  ├─ Category/
│  ├─ Comment/
│  └─ Post/
├─ stores/
│  ├─ AccountStore.ts
│  ├─ PostStore.ts
│  └─ WorksStore.ts
├─ utils/
└─ style.css
```

## 13. 依赖与构建说明

编辑器相关主要依赖：

- Tiptap 3（StarterKit、Heading、Underline、Highlight、Image、Link、Table、TextAlign、CodeBlockLowlight 等）。
- `lowlight` 与 `highlight.js`。
- `katex`。
- `nprogress`。

最近一次 `npm run build` 已于 2026-08-11 通过。构建会为按需加载的代码语言生成独立 chunk。

目前只有非阻塞警告：Post/编辑器相关主 chunk 超过 Vite 默认的 500 kB 提示阈值。功能不受影响，后续可考虑继续拆分编辑器、公式和图片相关模块，或按路由/能力延迟加载。

PowerShell 读取中文文档时若出现乱码，请显式使用：

```powershell
Get-Content -Encoding UTF8 HANDOFF.md
```