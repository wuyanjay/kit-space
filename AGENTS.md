# 项目开发规范

## 必读文档

- 修改任何页面、组件或样式前，必须完整阅读 `DESIGN.md`。
- `DESIGN.md` 是颜色、字体、间距、圆角、阴影、布局和交互规范的唯一设计依据。
- 不得自行添加 `DESIGN.md` 中不存在的设计规则。
- 除非用户明确要求，否则不要修改 `DESIGN.md`。
- 当需求与设计规范冲突时，先说明冲突，再询问用户如何处理。

## 技术栈

- 使用 Vue 3、TypeScript、Vue Router 和 Pinia。
- Vue 组件统一使用 `<script setup lang="ts">`。
- 不使用 Options API。
- 避免使用 `any`，Props、Emits、Store 状态必须有明确类型。
- 页面放在 `src/pages/`。
- 通用组件放在 `src/components/`。
- Pinia Store 放在 `src/stores/`。
- 路由配置放在 `src/router/`。
- 网络请求配置放在 `src/services/`。

## 组件规范

- Vue 组件使用 PascalCase 命名。
- 单个组件只负责一个清晰职责。
- 可复用逻辑优先抽取为 composable。
- 不要在组件中重复实现已有组件或工具函数。
- 页面组件可以组合业务组件，但不要堆积大量底层 UI 细节。

### .vue 单文件组件编写规范

所有 `.vue` 文件必须使用 Vue 3 Composition API，并采用以下固定结构：

```vue
<script setup lang="ts">
  // 逻辑代码
</script>

<template>
  <!-- 模板代码 -->
</template>

<style scoped>
  /* 当前组件私有样式 */
</style>
```

#### Script 规范

- 必须使用 `<script setup lang="ts">`。
- 禁止使用 Options API。
- 禁止显式使用 `any`。
- 仅导入类型时必须使用 `import type`。
- Props、Emits 及组件公共类型统一定义在组件目录的 `type.ts` 中。
- Props 使用 `defineProps`；存在默认值时使用 `withDefaults`。
- Emits 使用 `defineEmits`，必须声明事件名称和参数类型。
- 不得直接修改 Props。
- 派生状态使用 `computed`，不得通过 `watch` 模拟计算属性。
- `computed` 中不得执行异步请求或修改其他状态。
- 仅在确实需要响应副作用时使用 `watch` 或 `watchEffect`。
- 模板事件处理函数使用 `handleXxx` 命名，例如 `handleSubmit`。
- 生命周期、事件监听器和定时器必须在组件卸载时正确清理。

Script 内容按以下顺序组织：

1. Vue 及第三方依赖。
2. Store、Router 和项目公共模块。
3. 当前组件的子组件。
4. 类型导入。
5. Props 和 Emits。
6. Store 和 Router 实例。
7. 响应式状态。
8. Computed。
9. Watch。
10. 普通方法和事件处理方法。
11. 生命周期。

示例：

```vue
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'

import { useArticleStore } from '@/stores/ArticleStore'

import ArticleCard from '../cpns/ArticleCard.vue'

import type { ArticleListProps, ArticleListEmits } from '../type'

const props = withDefaults(defineProps<ArticleListProps>(), {
  pageSize: 10,
})

const emit = defineEmits<ArticleListEmits>()

const articleStore = useArticleStore()
const { articles, isLoading } = storeToRefs(articleStore)

const keyword = ref('')

const filteredArticles = computed(() =>
  articles.value.filter((article) => article.title.includes(keyword.value)),
)

function handleSelectArticle(articleId: string): void {
  emit('select', articleId)
}

onMounted(() => {
  articleStore.fetchArticlesAction(props.pageSize)
})
</script>
```

#### Template 规范

- Template 中只保留渲染和简单判断，不编写复杂业务逻辑。
- 复杂表达式必须提取为 `computed` 或独立方法。
- `v-for` 必须提供稳定且唯一的 `:key`，不得使用数组索引作为业务列表的 key。
- 不得在同一个元素上同时使用 `v-if` 和 `v-for`。
- 优先使用语义化 HTML，例如 `header`、`nav`、`main`、`section` 和 `button`。
- 点击操作优先使用 `button`，不得使用没有键盘支持的 `div` 模拟按钮。
- 图片必须提供有意义的 `alt`，纯装饰图片使用空 `alt=""`。
- 表单控件必须具有对应的 `label`。
- 不得在 Template 中直接调用会修改状态或发起请求的方法。
- 子组件事件使用 kebab-case，例如 `@update-value`。
- 双向绑定事件遵循 `update:modelValue` 规范。

#### Store 与请求规范

- `.vue` 文件不得直接导入 `src/services/` 中的请求方法。
- 正确调用链为：`.vue` → Pinia Action → Service。
- 跨组件共享状态从 Pinia Store 获取。
- 仅供当前组件使用的状态使用 `ref` 或 `reactive`。
- 从 Store 解构响应式状态时必须使用 `storeToRefs`。
- Store Action 方法名遵循 `OperationNameAction` 规范。

#### 子组件规范

- 仅供当前组件使用的子组件放入当前组件目录的 `cpns/`。
- 子组件不得绕过父组件直接修改父组件状态。
- 父组件通过 Props 向下传递数据，通过 Emits 接收子组件事件。
- 导入公共组件时必须通过该组件的 `index.ts`，不得跨目录引用其内部实现文件。

#### 样式规范

- 所有样式必须遵循 `DESIGN.md`。
- 优先使用 Tailwind CSS 工具类。
- 不得使用 Tailwind 任意值语法创建设计规范之外的颜色、间距、字号、圆角或阴影，例如禁止随意使用 `bg-[#123456]`。
- 组件独有且无法合理使用 Tailwind 表达的样式放在 `<style scoped>` 中。
- 全局样式只能放在项目全局样式文件中。
- 禁止在组件中添加阴影、渐变和圆角，因为 `DESIGN.md` 规定界面为纯平面、直角设计。
- 不得无理由使用 `:deep()`、`!important` 或全局选择器。
- 所有交互元素必须实现 hover、focus 和 disabled 状态。
- 页面和组件必须支持桌面端及移动端布局。

#### 组件拆分原则

出现以下情况时，应将内容拆分为子组件或 composable：

- 一段模板具有独立且清晰的业务职责。
- 同一段模板或逻辑出现两次以上。
- 组件包含多个互不相关的业务区域。
- 响应式逻辑可以被其他组件复用。
- 组件承担了数据请求、复杂状态处理和大量 UI 渲染等多个职责。

拆分时不得为了减少文件行数而创建没有独立职责的组件。


### 组件目录与导出规范

每个公共组件（components、pages）必须使用独立目录，结构如下：

```text
src/components/
└─ ComponentName/
   ├─ src/
   │  └─ ComponentName.vue
   ├─ cpns/
   │  └─ ChildComponent.vue
   ├─ type.ts
   └─ index.ts
```

### store目录与导出规范

每创建一个store，放在src/stores/路径下，文件命名为：

```text
src/stores/
└─ StoreName.ts
```

- 每个store文件中方法的命名规范为：`OperationNameAction`

### 网络请求目录与导出规范

每个公共请求必须使用独立目录，结构如下：

```text
src/services/
├─ ServicesName/
│  ├─ type.ts 
│  └─ index.ts
└─ index.ts

```

- 每个services文件夹中，方法的命名规范为：`ServicesNameAction`
- 在调用这里的具体请求方法时，组件不能直接从这里导入，正确的调用路径是：`.vue调用store封装的action` -> `store调用services封装的方法`

## 样式规范

- 优先使用 `DESIGN.md` 定义的设计 Token。
- 不得随意硬编码颜色、字号、间距、圆角和阴影。
- 页面必须适配桌面端和移动端。
- 交互元素必须具有 hover、focus 和 disabled 状态。
- 保证键盘操作、语义化 HTML 和基本无障碍支持。

## 状态与路由

- 仅跨组件共享或需要持久存在的状态放入 Pinia。
- 局部组件状态使用 `ref` 或 `reactive`。
- 非首页路由默认采用动态导入。
- 不要在组件中直接操作浏览器 URL，统一使用 Vue Router。

## 工作流程

- 修改前先检查现有实现和可复用组件。
- 不随意增加生产依赖。
- 完成后运行 `npm run build`。
- 如果无法遵守某条规范，需要在结果中说明原因。
- 最终说明修改了哪些文件以及执行了哪些验证。

## 测试用户的邮件和密码

- 在验证修改或者新开发的功能时务必使用下面的账号进行登录和验证

```
email: pctjub_@deepmails.org
password: 123456aA
```