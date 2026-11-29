const focusableElementSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

export function findFocusableElements(containerElement: HTMLElement) {
  return [...containerElement.querySelectorAll<HTMLElement>(focusableElementSelector)]
}

/** Find what should get the focus when a panel opens: the element marked autofocus, then the first focusable one. */
export function findInitialFocusElement(containerElement: HTMLElement) {
  return containerElement.querySelector<HTMLElement>('[autofocus]') ?? findFocusableElements(containerElement)[0]
}
