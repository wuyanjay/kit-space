import Image from '@tiptap/extension-image'
import { mergeAttributes } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'

import ImageNodeView from '../cpns/ImageNodeView.vue'

export type ImageAlignment = 'left' | 'center' | 'right'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    richImage: {
      setImageAlignment: (alignment: ImageAlignment) => ReturnType
      setImageWidth: (width: number | null) => ReturnType
    }
  }
}

const alignmentStyles: Record<ImageAlignment, string> = {
  left: 'display:block;margin-left:0;margin-right:auto',
  center: 'display:block;margin-left:auto;margin-right:auto',
  right: 'display:block;margin-left:auto;margin-right:0',
}

export const RichImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alignment: {
        default: 'center',
        parseHTML: (element) => element.getAttribute('data-align') || 'center',
        renderHTML: (attributes) => ({ 'data-align': attributes.alignment }),
      },
      width: {
        default: null,
        parseHTML: (element) => {
          const value = Number(element.getAttribute('data-width'))
          return Number.isFinite(value) && value > 0 ? value : null
        },
        renderHTML: (attributes) =>
          attributes.width ? { 'data-width': String(attributes.width) } : {},
      },
      pendingId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-pending-id'),
        renderHTML: (attributes) =>
          attributes.pendingId
            ? { 'data-pending-id': String(attributes.pendingId) }
            : {},
      },
      caption: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-caption') || '',
        renderHTML: (attributes) =>
          attributes.caption
            ? { 'data-caption': String(attributes.caption) }
            : {},
      },
    }
  },

  renderHTML({ node, HTMLAttributes }) {
    const alignment = (node.attrs.alignment || 'center') as ImageAlignment
    const width = Number(node.attrs.width)
    const style = [alignmentStyles[alignment]]

    if (Number.isFinite(width) && width > 0) {
      style.push(`width:${width}px;max-width:100%`)
    } else {
      style.push('max-width:100%')
    }

    return [
      'img',
      mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
        {
          'data-align': alignment,
          'data-width': Number.isFinite(width) && width > 0 ? width : undefined,
          style: style.join(';'),
        },
      ),
    ]
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setImageAlignment:
        (alignment) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, { alignment }),
      setImageWidth:
        (width) =>
        ({ commands }) =>
          commands.updateAttributes(this.name, { width }),
    }
  },

  addNodeView() {
    return VueNodeViewRenderer(ImageNodeView)
  },
})
