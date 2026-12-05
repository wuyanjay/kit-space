import Highlight from '@tiptap/extension-highlight'
import { getStyleProperty } from '@tiptap/core'

export const RichHighlight = Highlight.extend({
  addAttributes() {
    if (!this.options.multicolor) return {}

    return {
      color: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute('data-color') ||
          getStyleProperty(element, 'background-color') ||
          element.style.backgroundColor,
        renderHTML: (attributes) => {
          if (!attributes.color) return {}

          return {
            'data-color': attributes.color,
            style: `background-color: ${attributes.color}; color: var(--color-surface-container-lowest)`,
          }
        },
      },
    }
  },
})
