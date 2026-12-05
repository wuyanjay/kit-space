<script setup lang="ts">
import katex from 'katex'
import { nextTick, ref, watch } from 'vue'
import 'katex/dist/katex.min.css'

import {
  codeLowlight,
  ensureCodeLanguage,
} from '@/utils/codeHighlighting'
import {
  getCodeBracketClassName,
  getCodeBracketHighlights,
} from '@/utils/codeBrackets'

import type {
  PostRendererEmits,
  PostRendererExposed,
  PostRendererProps,
  RenderedHeading,
} from '../type'
import type {
  CodeBracketHighlight,
  HighlightTreeNode,
} from '@/utils/codeBrackets'
import type { JSONContent } from '@tiptap/core'

type RenderedImageAlignment = 'left' | 'center' | 'right'

interface RenderedImagePresentation {
  alignment: RenderedImageAlignment
  caption: string
  width: number | null
}

const props = defineProps<PostRendererProps>()
const emit = defineEmits<PostRendererEmits>()

const contentRoot = ref<HTMLElement | null>(null)
const collapsedHeadingIds = new Set<string>()
let renderedHeadings: RenderedHeading[] = []
let enhancementRequest = 0

function collectImagePresentations(
  node: JSONContent | null | undefined,
  presentations: RenderedImagePresentation[] = [],
): RenderedImagePresentation[] {
  if (!node) return presentations

  if (node.type === 'image') {
    const attributes = node.attrs as Record<string, unknown> | undefined
    const width = Number(attributes?.width)
    const alignmentValue = attributes?.alignment
    const alignment: RenderedImageAlignment =
      alignmentValue === 'left' || alignmentValue === 'right'
        ? alignmentValue
        : 'center'

    presentations.push({
      alignment,
      caption:
        typeof attributes?.caption === 'string' ? attributes.caption.trim() : '',
      width: Number.isFinite(width) && width > 0 ? width : null,
    })
  }

  node.content?.forEach((child) => {
    collectImagePresentations(child, presentations)
  })
  return presentations
}

function appendHighlightedNodes(
  parent: HTMLElement,
  nodes: HighlightTreeNode[],
): void {
  nodes.forEach((node) => {
    if (node.type === 'text') {
      parent.append(document.createTextNode(node.value || ''))
      return
    }

    const span = document.createElement('span')
    const classNames = node.properties?.className ?? []
    if (classNames.length) span.className = classNames.join(' ')
    appendHighlightedNodes(span, node.children ?? [])
    parent.append(span)
  })
}

function applyBracketHighlights(
  codeElement: HTMLElement,
  highlights: CodeBracketHighlight[],
): void {
  const walker = document.createTreeWalker(codeElement, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  let currentNode = walker.nextNode()

  while (currentNode) {
    if (currentNode instanceof Text) textNodes.push(currentNode)
    currentNode = walker.nextNode()
  }

  let documentOffset = 0
  textNodes.forEach((textNode) => {
    const value = textNode.data
    const nodeStart = documentOffset
    const nodeEnd = nodeStart + value.length
    const nodeHighlights = highlights.filter(
      (highlight) =>
        highlight.start >= nodeStart && highlight.end <= nodeEnd,
    )
    documentOffset = nodeEnd

    if (!nodeHighlights.length) return

    const fragment = document.createDocumentFragment()
    let localOffset = 0
    nodeHighlights.forEach((highlight) => {
      const highlightStart = highlight.start - nodeStart
      const highlightEnd = highlight.end - nodeStart
      if (highlightStart > localOffset) {
        fragment.append(document.createTextNode(value.slice(localOffset, highlightStart)))
      }

      const span = document.createElement('span')
      span.className = getCodeBracketClassName(highlight)
      span.textContent = value.slice(highlightStart, highlightEnd)
      fragment.append(span)
      localOffset = highlightEnd
    })

    if (localOffset < value.length) {
      fragment.append(document.createTextNode(value.slice(localOffset)))
    }
    textNode.replaceWith(fragment)
  })
}

function getHeadingLevel(element: Element): number | null {
  if (!/^H[1-3]$/.test(element.tagName)) return null
  return Number(element.tagName.slice(1))
}

function applyHeadingFolds(headings: RenderedHeading[]): void {
  const root = contentRoot.value
  if (!root) return

  Array.from(root.children).forEach((element) => {
    element.classList.remove('wuyan-heading-folded-content')
    element.removeAttribute('data-heading-folded-hidden')
  })

  headings.forEach((heading) => {
    const headingElement = root.querySelector<HTMLElement>(
      `#${CSS.escape(heading.id)}`,
    )
    const toggle = headingElement?.querySelector<HTMLButtonElement>(
      ':scope > [data-heading-fold-toggle="true"]',
    )
    const collapsed = collapsedHeadingIds.has(heading.id)

    if (toggle) {
      const actionLabel = collapsed ? '展开' : '折叠'
      toggle.textContent = collapsed ? '▸' : '▾'
      toggle.setAttribute('aria-expanded', String(!collapsed))
      toggle.setAttribute('aria-label', `${actionLabel}当前标题内容`)
      toggle.title = `${actionLabel}当前标题内容`
    }
    if (!collapsed || !headingElement) return

    let sibling = headingElement.nextElementSibling
    while (sibling) {
      const siblingLevel = getHeadingLevel(sibling)
      if (siblingLevel !== null && siblingLevel <= heading.level) break
      sibling.classList.add('wuyan-heading-folded-content')
      sibling.setAttribute('data-heading-folded-hidden', 'true')
      sibling = sibling.nextElementSibling
    }
  })
}

function installHeadingFoldButtons(headings: RenderedHeading[]): void {
  const root = contentRoot.value
  if (!root) return

  const currentIds = new Set(headings.map((heading) => heading.id))
  collapsedHeadingIds.forEach((id) => {
    if (!currentIds.has(id)) collapsedHeadingIds.delete(id)
  })

  headings.forEach((heading) => {
    const headingElement = root.querySelector<HTMLElement>(
      `#${CSS.escape(heading.id)}`,
    )
    if (!headingElement) return

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'wuyan-heading-fold-toggle'
    button.dataset.headingFoldToggle = 'true'
    button.addEventListener('click', () => {
      if (collapsedHeadingIds.has(heading.id)) {
        collapsedHeadingIds.delete(heading.id)
      } else {
        collapsedHeadingIds.add(heading.id)
      }
      applyHeadingFolds(headings)
    })
    headingElement.prepend(button)
  })

  applyHeadingFolds(headings)
}

function revealPreviewHeading(headingId: string): void {
  const root = contentRoot.value
  const target = root?.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`)
  if (!root || !target) return

  const headings = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3'))
  headings.forEach((heading) => {
    if (!collapsedHeadingIds.has(heading.id)) return
    const headingLevel = getHeadingLevel(heading)
    if (headingLevel === null) return

    let sibling = heading.nextElementSibling
    while (sibling) {
      if (sibling === target) {
        collapsedHeadingIds.delete(heading.id)
        break
      }
      const siblingLevel = getHeadingLevel(sibling)
      if (siblingLevel !== null && siblingLevel <= headingLevel) break
      sibling = sibling.nextElementSibling
    }
  })
}

async function refreshContentEnhancements(): Promise<void> {
  const request = ++enhancementRequest
  const root = contentRoot.value
  if (!root) return

  root.querySelectorAll<HTMLElement>('mark').forEach((mark) => {
    mark.style.color = 'var(--color-surface-container-lowest)'
  })

  const usedHeadingIds = new Set<string>()
  const headings = Array.from(root.querySelectorAll<HTMLElement>('h1, h2, h3')).map(
    (heading, index): RenderedHeading => {
      let headingId = heading.id
      let suffix = 1

      if (!headingId || usedHeadingIds.has(headingId)) {
        headingId = `preview-heading-${index + 1}`
        while (usedHeadingIds.has(headingId)) {
          headingId = `preview-heading-${index + 1}-${suffix}`
          suffix += 1
        }
        heading.id = headingId
      }
      usedHeadingIds.add(headingId)

      return {
        id: headingId,
        text: heading.textContent?.trim() || '未命名标题',
        level: Number(heading.tagName.slice(1)),
      }
    },
  )

  root
    .querySelectorAll<HTMLElement>('[data-type="math-inline"], [data-type="math-block"]')
    .forEach((element) => {
      const latex =
        element.dataset.latex || element.getAttribute('latex') || ''
      if (!latex) return

      try {
        katex.render(latex, element, {
          displayMode: element.dataset.type === 'math-block',
          throwOnError: false,
        })
      } catch {
        element.textContent = latex
      }
    })

  const codeElements = Array.from(
    root.querySelectorAll<HTMLElement>('pre code'),
  )
  await Promise.all(
    codeElements.map(async (codeElement) => {
      const languageClass = Array.from(codeElement.classList).find((className) =>
        className.startsWith('language-'),
      )
      const requestedLanguage =
        languageClass?.slice('language-'.length) || 'plaintext'
      const language = await ensureCodeLanguage(requestedLanguage)
      if (request !== enhancementRequest || !codeLowlight.registered(language)) {
        return
      }

      const source = codeElement.textContent || ''
      const tree = codeLowlight.highlight(language, source)
      const bracketHighlights = getCodeBracketHighlights(
        source,
        tree.children as HighlightTreeNode[],
      )
      codeElement.className = `language-${language}`
      codeElement.replaceChildren()
      appendHighlightedNodes(codeElement, tree.children as HighlightTreeNode[])
      applyBracketHighlights(codeElement, bracketHighlights)
    }),
  )

  if (request !== enhancementRequest) return

  const imagePresentations = collectImagePresentations(props.contentJson)
  root.querySelectorAll<HTMLImageElement>('img').forEach((image, index) => {
    const presentation = imagePresentations[index]
    if (presentation) {
      image.dataset.align = presentation.alignment
      if (presentation.caption) image.dataset.caption = presentation.caption
      else delete image.dataset.caption

      if (presentation.width) image.dataset.width = String(presentation.width)
      else {
        delete image.dataset.width
        image.style.removeProperty('width')
      }
    }

    const width = presentation
      ? presentation.width
      : Number(image.dataset.width)
    if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
      image.style.width = `${Math.min(1200, Math.max(80, width))}px`
      image.style.maxWidth = '100%'
    }
  })

  root.querySelectorAll<HTMLImageElement>('img[data-caption]').forEach((image) => {
    const caption = image.dataset.caption?.trim()
    if (!caption || image.parentElement?.matches('figure[data-rendered-image]')) {
      return
    }

    const figure = document.createElement('figure')
    const figcaption = document.createElement('figcaption')
    figure.dataset.renderedImage = 'true'
    figure.dataset.align = image.dataset.align || 'center'
    figcaption.textContent = caption
    image.before(figure)
    figure.append(image, figcaption)
  })

  installHeadingFoldButtons(headings)
  renderedHeadings = headings
  emit('headings-change', headings)
}

function scrollToHeading(headingId: string): void {
  revealPreviewHeading(headingId)
  applyHeadingFolds(renderedHeadings)

  window.requestAnimationFrame(() => {
    contentRoot.value
      ?.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

watch(
  [() => props.html, () => props.contentJson],
  async () => {
    await nextTick()
    await refreshContentEnhancements()
  },
  { immediate: true },
)

defineExpose<PostRendererExposed>({ scrollToHeading })
</script>

<template>
  <article ref="contentRoot" class="post-content wuyan-rich-content" v-html="html"></article>
</template>

<style scoped>
.post-content :deep(h1),
.post-content :deep(h2),
.post-content :deep(h3) {
  scroll-margin-top: 7rem;
}

.post-content :deep(img[data-align="left"]) { display: block; margin-right: auto; margin-left: 0; }
.post-content :deep(img[data-align="center"]) { display: block; margin-right: auto; margin-left: auto; }
.post-content :deep(img[data-align="right"]) { display: block; margin-right: 0; margin-left: auto; }

.post-content :deep(figure[data-rendered-image]) {
  display: table;
  max-width: 100%;
}

.post-content :deep(figure[data-rendered-image][data-align="left"]) { margin-right: auto; margin-left: 0; }
.post-content :deep(figure[data-rendered-image][data-align="center"]) { margin-right: auto; margin-left: auto; }
.post-content :deep(figure[data-rendered-image][data-align="right"]) { margin-right: 0; margin-left: auto; }
.post-content :deep(figure[data-rendered-image] img) { width: 100%; }
.post-content :deep(figure[data-rendered-image] figcaption) {
  border: 2px solid var(--color-primary);
  border-top: 0;
  padding: 0.625rem 0.75rem;
  color: var(--color-on-surface-variant);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  line-height: 1.5;
}

/*
 * 图片 HTML 会携带用于对齐的内联 display 样式，因此预览折叠需要用
 * 独立状态覆盖该样式；移除状态属性后，图片会恢复原有布局。
 */
.post-content :deep([data-heading-folded-hidden="true"]) {
  display: none !important;
}

</style>
