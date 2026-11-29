import { afterEach, describe, expect, it } from 'vitest'
import { findFocusableElements, findInitialFocusElement } from './focusableElements'

function createPanel(panelMarkup: string) {
  const panelElement = document.createElement('div')

  panelElement.innerHTML = panelMarkup
  document.body.append(panelElement)
  return panelElement
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('focusable elements', () => {
  it('lists the elements a keyboard can reach, without the disabled ones', () => {
    const panelElement = createPanel(
      '<button>Cancel</button><button disabled>Off</button><a href="#">Help</a><span tabindex="-1">Skip</span><input>',
    )

    expect(findFocusableElements(panelElement).map((focusableElement) => focusableElement.tagName)).toEqual([
      'BUTTON',
      'A',
      'INPUT',
    ])
  })

  it('starts with the element marked autofocus, then with the first focusable one', () => {
    expect(findInitialFocusElement(createPanel('<button>Cancel</button><input autofocus>'))?.tagName).toBe('INPUT')
    expect(findInitialFocusElement(createPanel('<p>Text</p><button>Cancel</button>'))?.textContent).toBe('Cancel')
    expect(findInitialFocusElement(createPanel('<p>Text</p>'))).toBeUndefined()
  })
})
