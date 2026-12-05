import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { canJoin } from '@tiptap/pm/transform'

function getAdjacentOrderedListBoundary(
  doc: Parameters<typeof canJoin>[0],
): number | null {
  let boundary = 0

  for (let index = 0; index < doc.childCount - 1; index += 1) {
    boundary += doc.child(index).nodeSize
    const currentNode = doc.child(index)
    const nextNode = doc.child(index + 1)

    if (
      currentNode.type.name === 'orderedList' &&
      nextNode.type.name === 'orderedList' &&
      canJoin(doc, boundary)
    ) {
      return boundary
    }
  }

  return null
}

export const OrderedListContinuation = Extension.create({
  name: 'orderedListContinuation',

  addGlobalAttributes() {
    return [
      {
        types: ['orderedList'],
        attributes: {
          listStartOffset: {
            default: 0,
            parseHTML: (element) => {
              const start = Number(element.getAttribute('start') || 1)
              return Number.isFinite(start) ? Math.max(0, start - 1) : 0
            },
            renderHTML: (attributes) => {
              const start = Number(attributes.start || 1)
              const offset = Number.isFinite(start) ? Math.max(0, start - 1) : 0

              return {
                'data-list-start': String(offset + 1),
                style: `--wuyan-list-start: ${offset}`,
              }
            },
          },
        },
      },
    ]
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('orderedListContinuation'),
        appendTransaction: (transactions, _oldState, newState) => {
          if (!transactions.some((transaction) => transaction.docChanged)) {
            return null
          }

          const boundary = getAdjacentOrderedListBoundary(newState.doc)
          if (boundary === null) return null

          return newState.tr.join(boundary)
        },
      }),
    ]
  },
})
