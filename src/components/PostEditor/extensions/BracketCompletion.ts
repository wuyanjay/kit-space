import { Extension, InputRule } from '@tiptap/core'
import { Plugin, TextSelection } from '@tiptap/pm/state'

const bracketPairs: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
  '（': '）',
  '【': '】',
}

const keyboardBracketPairs: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
}

const fullWidthBracketPairs: Record<string, string> = {
  '（': '）',
  '【': '】',
}

function createFullWidthBracketRule(
  opening: string,
  closing: string,
): InputRule {
  return new InputRule({
    find: new RegExp(`${opening}$`),
    handler: ({ state, range }) => {
      const insertedByComposition =
        state.doc.textBetween(range.from, range.to, '', '') === opening
      const transaction = state.tr

      if (insertedByComposition) {
        transaction
          .insertText(closing, range.to)
          .setSelection(TextSelection.create(transaction.doc, range.to))
        return
      }

      const selectedText = state.doc.textBetween(
        range.from,
        range.to,
        '',
        '',
      )
      transaction
        .insertText(`${opening}${selectedText}${closing}`, range.from, range.to)
        .setSelection(
          TextSelection.create(
            transaction.doc,
            range.from + opening.length,
            range.to + opening.length,
          ),
        )
    },
  })
}

function insertBracketPair(
  view: Parameters<NonNullable<Plugin['props']['handleTextInput']>>[0],
  from: number,
  to: number,
  opening: string,
  closing: string,
): boolean {
  const start = view.state.doc.resolve(from)
  const end = view.state.doc.resolve(to)
  if (!start.sameParent(end)) return false

  const transaction = view.state.tr
  if (from === to) {
    transaction
      .insertText(`${opening}${closing}`, from)
      .setSelection(TextSelection.create(transaction.doc, from + opening.length))
  } else {
    const selectedText = view.state.doc.textBetween(from, to, '', '')
    transaction
      .insertText(`${opening}${selectedText}${closing}`, from, to)
      .setSelection(
        TextSelection.create(
          transaction.doc,
          from + opening.length,
          to + opening.length,
        ),
      )
  }

  view.dispatch(transaction.scrollIntoView())
  return true
}

export const BracketCompletion = Extension.create({
  name: 'bracketCompletion',
  priority: 1050,

  addKeyboardShortcuts() {
    const removeEmptyPair = (): boolean => {
      const { state, view } = this.editor
      const { selection } = state
      if (
        !(selection instanceof TextSelection) ||
        !selection.empty ||
        selection.from <= selection.$from.start()
      ) {
        return false
      }

      const previousCharacter = state.doc.textBetween(
        selection.from - 1,
        selection.from,
        '',
        '',
      )
      const nextCharacter = state.doc.textBetween(
        selection.from,
        selection.from + 1,
        '',
        '',
      )
      if (bracketPairs[previousCharacter] !== nextCharacter) return false

      view.dispatch(
        state.tr
          .delete(selection.from - 1, selection.from + 1)
          .scrollIntoView(),
      )
      return true
    }

    return {
      Backspace: removeEmptyPair,
    }
  },

  addInputRules() {
    return Object.entries(fullWidthBracketPairs).map(([opening, closing]) =>
      createFullWidthBracketRule(opening, closing),
    )
  },

  addProseMirrorPlugins() {
    const closingBrackets = new Set(Object.values(bracketPairs))

    return [
      new Plugin({
        props: {
          handleKeyDown(view, event) {
            if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
              return false
            }

            const { from, to } = view.state.selection
            const closing = keyboardBracketPairs[event.key]
            if (closing) {
              event.preventDefault()
              return insertBracketPair(view, from, to, event.key, closing)
            }

            if (!closingBrackets.has(event.key) || from !== to) return false
            const nextCharacter = view.state.doc.textBetween(
              from,
              from + event.key.length,
              '',
              '',
            )
            if (nextCharacter !== event.key) return false

            event.preventDefault()
            view.dispatch(
              view.state.tr
                .setSelection(TextSelection.create(view.state.doc, from + event.key.length))
                .scrollIntoView(),
            )
            return true
          },
          handleTextInput(view, from, to, text) {
            if (!Object.values(fullWidthBracketPairs).includes(text) || from !== to) {
              return false
            }
            const nextCharacter = view.state.doc.textBetween(
              from,
              from + text.length,
              '',
              '',
            )
            if (nextCharacter !== text) return false

            view.dispatch(
              view.state.tr
                .setSelection(TextSelection.create(view.state.doc, from + text.length))
                .scrollIntoView(),
            )
            return true
          },
        },
      }),
    ]
  },
})
