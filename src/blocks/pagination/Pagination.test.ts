import { afterEach, describe, expect, it } from 'vitest'
import { type Component, createApp, h, nextTick, ref, type App } from 'vue'
import { KPagination, type PaginationProps } from '.'
import type { KuinaOptions } from '../../shared/types/kuina-options'
import { createKuina } from '../../shared/utils/createKuina'

const mountedApps: App[] = []

function mountPagination(
  paginationProps: Partial<PaginationProps> = {},
  initialPage = 1,
  initialRowsPerPage = 10,
  kuinaOptions?: KuinaOptions,
) {
  const page = ref(initialPage)
  const rowsPerPage = ref(initialRowsPerPage)
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(KPagination as Component, {
        totalRowCount: 95,
        ...paginationProps,
        'page': page.value,
        'onUpdate:page': (nextPage: number) => {
          page.value = nextPage
        },
        'rowsPerPage': rowsPerPage.value,
        'onUpdate:rowsPerPage': (nextRowsPerPage: number) => {
          rowsPerPage.value = nextRowsPerPage
        },
      }),
  })
  if (kuinaOptions) app.use(createKuina(kuinaOptions))
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    page,
    rowsPerPage,
    appRoot,
    findButton: (buttonLabel: string) =>
      [...appRoot.querySelectorAll<HTMLButtonElement>('button')].find((pageButton) =>
        pageButton.textContent?.includes(buttonLabel),
      )!,
    findPageInput: () => appRoot.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!,
    readPageCount: () => appRoot.querySelector('nav span[id]')?.textContent?.trim(),
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

async function typePage(pageInput: HTMLInputElement, typedPage: string) {
  pageInput.value = typedPage
  pageInput.dispatchEvent(new Event('input', { bubbles: true }))
  await flushVueUpdates()
}

afterEach(() => {
  mountedApps.splice(0).forEach((mountedApp) => mountedApp.unmount())
  document.body.replaceChildren()
})

describe('KPagination', () => {
  it('takes its texts from the labels the app gives, its own props first', () => {
    const { findButton, readPageCount } = mountPagination({ nextLabel: 'Onward' }, 1, 10, {
      labels: {
        'pagination.previous': 'Précédent',
        'pagination.next': 'Suivant',
        'pagination.pageCount': (pageCount) => `sur ${pageCount}`,
      },
    })

    expect(readPageCount()).toBe('sur 10')
    expect(findButton('Précédent')).toBeDefined()
    expect(findButton('Onward')).toBeDefined()
  })

  it('counts the pages and moves between them with Previous and Next', async () => {
    const { page, findButton, readPageCount, findPageInput } = mountPagination()

    expect(readPageCount()).toBe('of 10')
    expect(findButton('Previous').disabled).toBe(true)

    findButton('Next').click()
    await flushVueUpdates()

    expect(page.value).toBe(2)
    expect(findPageInput().value).toBe('2')
    expect(findButton('Previous').disabled).toBe(false)
  })

  it('stops at the last page and accepts a page count from the server', () => {
    const { findButton, readPageCount } = mountPagination({ totalRowCount: undefined, pageCount: 4 }, 4)

    expect(readPageCount()).toBe('of 4')
    expect(findButton('Next').disabled).toBe(true)
  })

  it('goes to a typed page on Enter, kept within the pages, and ignores what is not a number', async () => {
    const { page, findPageInput } = mountPagination()

    await typePage(findPageInput(), '7')
    findPageInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushVueUpdates()

    expect(page.value).toBe(7)

    await typePage(findPageInput(), '99')
    findPageInput().dispatchEvent(new FocusEvent('blur'))
    await flushVueUpdates()

    expect(page.value).toBe(10)

    await typePage(findPageInput(), 'abc')
    findPageInput().dispatchEvent(new FocusEvent('blur'))
    await flushVueUpdates()

    expect(page.value).toBe(10)
    expect(findPageInput().value).toBe('10')
  })

  it('moves one page with the arrow keys in the page field', async () => {
    const { page, findPageInput } = mountPagination({}, 3)

    findPageInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }))
    await flushVueUpdates()

    expect(page.value).toBe(4)

    findPageInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await flushVueUpdates()

    expect(page.value).toBe(3)
  })

  it('keeps the first shown row on screen when the rows per page change', async () => {
    const { page, rowsPerPage, appRoot } = mountPagination({}, 5)

    appRoot.querySelector<HTMLElement>('[role="combobox"]')?.click()
    await flushVueUpdates()
    ;[...document.querySelectorAll<HTMLElement>('[role="option"]')]
      .find((rowsPerPageOption) => rowsPerPageOption.textContent?.trim() === '25')
      ?.click()
    await flushVueUpdates()

    expect(rowsPerPage.value).toBe(25)
    expect(page.value).toBe(2)
  })

  it('translates its texts and hides the rows per page when there is no choice', () => {
    const { appRoot, readPageCount, findPageInput } = mountPagination({
      rowsPerPageOptions: [],
      label: 'Pagination des transactions',
      pageLabel: 'Page',
      pageCountLabel: (pageCount) => `sur ${pageCount}`,
    })

    expect(appRoot.querySelector('nav')?.getAttribute('aria-label')).toBe('Pagination des transactions')
    expect(appRoot.querySelector('[role="combobox"]')).toBeNull()
    expect(readPageCount()).toBe('sur 10')
    expect(findPageInput().getAttribute('aria-describedby')).toBe(appRoot.querySelector('nav span[id]')?.id)
  })
})
