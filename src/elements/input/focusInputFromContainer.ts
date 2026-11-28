const textSelectionInputTypes = new Set(['text', 'search', 'tel', 'url', 'password'])

const interactiveAdornmentSelector = "button, [type='button'], [role='button'], [role='menuitem']"

function isPressBeforeInput(fieldInput: HTMLInputElement, pointerEvent: MouseEvent) {
  const inputBox = fieldInput.getBoundingClientRect()
  const isRightToLeft = getComputedStyle(fieldInput).direction === 'rtl'
  const isPressBeforeInlineStart = isRightToLeft
    ? pointerEvent.clientX > inputBox.right
    : pointerEvent.clientX < inputBox.left

  return pointerEvent.clientY < inputBox.top || isPressBeforeInlineStart
}

function selectEdgeWord(fieldInput: HTMLInputElement, selectsFirstWord: boolean) {
  const fieldWords = fieldInput.value.match(/\w+|[^\w\s]/g) ?? []
  const edgeWord = selectsFirstWord ? fieldWords.at(0) : fieldWords.at(-1)

  if (!edgeWord) return

  const edgeWordStart = selectsFirstWord ? fieldInput.value.indexOf(edgeWord) : fieldInput.value.lastIndexOf(edgeWord)
  fieldInput.setSelectionRange(edgeWordStart, edgeWordStart + edgeWord.length)
}

/** Focus the input when its container or a static adornment is pressed, and place the caret like the SDK Input does. */
export function focusInputFromContainer(fieldInput: HTMLInputElement, pointerEvent: MouseEvent) {
  const pressedElement = pointerEvent.target

  if (!(pressedElement instanceof Element) || fieldInput.contains(pressedElement)) return
  if (pressedElement.closest(interactiveAdornmentSelector)) return

  pointerEvent.preventDefault()

  if (document.activeElement !== fieldInput) fieldInput.focus()
  if (!textSelectionInputTypes.has(fieldInput.type)) return

  const pressedBeforeInput = isPressBeforeInput(fieldInput, pointerEvent)

  if (pointerEvent.detail === 1) {
    const caretPosition = pressedBeforeInput ? 0 : fieldInput.value.length
    fieldInput.setSelectionRange(caretPosition, caretPosition)
  } else if (pointerEvent.detail === 2) {
    selectEdgeWord(fieldInput, pressedBeforeInput)
  } else {
    fieldInput.select()
  }
}
