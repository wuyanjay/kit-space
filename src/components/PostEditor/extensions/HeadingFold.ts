import { Extension } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

import type { Editor } from '@tiptap/core'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import type { EditorView } from '@tiptap/pm/view'

interface HeadingSection {
  id: string
  level: number
  position: number
  contentStart: number
  contentEnd: number
}

interface HeadingFoldState {
  collapsedIds: Set<string>
}

type HeadingFoldMeta =
  | { type: 'toggle'; headingId: string }
  | { type: 'reveal'; headingId: string }

const headingFoldPluginKey = new PluginKey<HeadingFoldState>('headingFold')

function getHeadingSections(document: ProseMirrorNode): HeadingSection[] {
  const headings: Omit<HeadingSection, 'contentEnd'>[] = []

  document.descendants((node, position) => {
    if (node.type.name !== 'heading') return true

    const id = String(node.attrs.id || '')
    if (id) {
      headings.push({
        id,
        level: Number(node.attrs.level || 1),
        position,
        contentStart: position + node.nodeSize,
      })
    }
    return false
  })

  return headings.map((heading, index) => {
    const nextBoundary = headings
      .slice(index + 1)
      .find((candidate) => candidate.level <= heading.level)

    return {
      ...heading,
      contentEnd: nextBoundary?.position ?? document.content.size,
    }
  })
}

function createToggleButton(
  view: EditorView,
  section: HeadingSection,
  collapsed: boolean,
): HTMLButtonElement {
  const button = document.createElement('button')
  const actionLabel = collapsed ? '展开' : '折叠'

  button.type = 'button'
  button.className = 'wuyan-heading-fold-toggle'
  button.dataset.headingFoldToggle = 'true'
  button.contentEditable = 'false'
  button.setAttribute('aria-expanded', String(!collapsed))
  button.setAttribute('aria-label', `${actionLabel}当前标题内容`)
  button.title = `${actionLabel}当前标题内容`
  button.textContent = collapsed ? '▸' : '▾'
  button.addEventListener('mousedown', (event) => {
    event.preventDefault()
    event.stopPropagation()
  })
  button.addEventListener('click', (event) => {
    event.preventDefault()
    event.stopPropagation()
    const meta: HeadingFoldMeta = {
      type: 'toggle',
      headingId: section.id,
    }
    const { selection } = view.state
    const transaction = view.state.tr.setMeta(headingFoldPluginKey, meta)

    if (
      !collapsed &&
      selection.from >= section.contentStart &&
      selection.from < section.contentEnd
    ) {
      transaction.setSelection(
        TextSelection.create(transaction.doc, section.contentStart - 1),
      )
    }
    view.dispatch(transaction)
  })

  return button
}

function revealHeading(
  collapsedIds: Set<string>,
  sections: HeadingSection[],
  headingId: string,
): Set<string> {
  const target = sections.find((section) => section.id === headingId)
  if (!target) return collapsedIds

  const nextCollapsedIds = new Set(collapsedIds)
  sections.forEach((section) => {
    if (
      nextCollapsedIds.has(section.id) &&
      target.position >= section.contentStart &&
      target.position < section.contentEnd
    ) {
      nextCollapsedIds.delete(section.id)
    }
  })
  return nextCollapsedIds
}

export function revealHeadingInEditor(
  editor: Editor,
  headingId: string,
): void {
  const meta: HeadingFoldMeta = { type: 'reveal', headingId }
  editor.view.dispatch(editor.state.tr.setMeta(headingFoldPluginKey, meta))
}

export const HeadingFold = Extension.create({
  name: 'headingFold',

  addProseMirrorPlugins() {
    return [
      new Plugin<HeadingFoldState>({
        key: headingFoldPluginKey,
        state: {
          init: () => ({ collapsedIds: new Set<string>() }),
          apply: (transaction, value, _oldState, newState) => {
            const meta = transaction.getMeta(headingFoldPluginKey) as
              | HeadingFoldMeta
              | undefined
            let collapsedIds = new Set(value.collapsedIds)

            if (meta?.type === 'toggle') {
              if (collapsedIds.has(meta.headingId)) {
                collapsedIds.delete(meta.headingId)
              } else {
                collapsedIds.add(meta.headingId)
              }
            } else if (meta?.type === 'reveal') {
              collapsedIds = revealHeading(
                collapsedIds,
                getHeadingSections(newState.doc),
                meta.headingId,
              )
            }

            if (transaction.docChanged) {
              const currentIds = new Set(
                getHeadingSections(newState.doc).map((section) => section.id),
              )
              collapsedIds.forEach((id) => {
                if (!currentIds.has(id)) collapsedIds.delete(id)
              })
            }

            return { collapsedIds }
          },
        },
        props: {
          decorations(state) {
            const pluginState = headingFoldPluginKey.getState(state)
            if (!pluginState) return DecorationSet.empty

            const sections = getHeadingSections(state.doc)
            const decorations: Decoration[] = sections.map((section) => {
              const collapsed = pluginState.collapsedIds.has(section.id)
              return Decoration.widget(
                section.position + 1,
                (view) => createToggleButton(view, section, collapsed),
                {
                  key: `heading-fold-${section.id}-${collapsed ? 'collapsed' : 'expanded'}`,
                  side: -1,
                },
              )
            })
            const collapsedSections = sections.filter((section) =>
              pluginState.collapsedIds.has(section.id),
            )

            if (collapsedSections.length > 0) {
              state.doc.forEach((node, position) => {
                const isHidden = collapsedSections.some(
                  (section) =>
                    position >= section.contentStart &&
                    position < section.contentEnd,
                )
                if (!isHidden) return

                decorations.push(
                  Decoration.node(position, position + node.nodeSize, {
                    class: 'wuyan-heading-folded-content',
                    'data-heading-folded': 'true',
                  }),
                )
              })
            }

            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})
