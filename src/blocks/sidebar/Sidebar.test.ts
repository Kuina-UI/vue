import { CalendarDays, ChartColumn, LayoutGrid, Receipt } from '@lucide/vue'
import { router as inertiaRouter } from '@inertiajs/core'
import { Link } from '@inertiajs/vue3'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { type App, createApp, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter, type Router, RouterLink } from 'vue-router'
import { KSidebar, KSidebarProfile, type SidebarGroup } from '.'

const mountedApps: App[] = []

function createSidebarGroups(): SidebarGroup[] {
  return [
    {
      label: 'Dashboards',
      items: [
        { label: 'Overview', icon: LayoutGrid, href: '/overview', active: true },
        { label: 'Bills', icon: Receipt, href: '/bills', badge: 3, badgeColor: 'danger' },
        { label: 'Calendar', icon: CalendarDays },
      ],
    },
    {
      label: 'Analytics',
      items: [
        {
          label: 'Reports',
          icon: ChartColumn,
          items: [
            { label: 'Monthly summary', href: '/reports/monthly' },
            { label: 'Cash flow', href: '/reports/cash-flow' },
          ],
        },
      ],
    },
  ]
}

async function createAppRouter(currentPath: string) {
  const appRouter = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pagePath(.*)*', component: { render: () => null } }],
  })

  await appRouter.push(currentPath)
  await appRouter.isReady()

  return appRouter
}

function mountSidebar(sidebarProps: Record<string, unknown> = {}, { appRouter }: { appRouter?: Router } = {}) {
  const isOpened = ref(false)
  const isMobileOpened = ref(Boolean(sidebarProps.mobileOpened))
  const appRoot = document.createElement('div')
  document.body.append(appRoot)

  const app = createApp({
    render: () =>
      h(
        KSidebar,
        {
          'groups': createSidebarGroups(),
          ...sidebarProps,
          'opened': isOpened.value,
          'onUpdate:opened': (isNowOpened: boolean) => {
            isOpened.value = isNowOpened
          },
          'mobileOpened': isMobileOpened.value,
          'onUpdate:mobileOpened': (isNowMobileOpened: boolean) => {
            isMobileOpened.value = isNowMobileOpened
          },
        },
        {
          header: () => [h('span', { id: 'sidebar-logo' }, 'Kuina')],
          footer: () => [h('span', { id: 'sidebar-user' }, 'Avery Collins')],
        },
      ),
  })

  if (appRouter) app.use(appRouter)
  app.mount(appRoot)
  mountedApps.push(app)

  return {
    isOpened,
    isMobileOpened,
    appRoot,
    findNavigation: () => appRoot.querySelector<HTMLElement>('nav')!,
    findRow: (rowLabel: string) =>
      [...appRoot.querySelectorAll<HTMLElement>('nav a, nav button')].find((sidebarRow) =>
        sidebarRow.textContent?.trim().startsWith(rowLabel),
      )!,
    findDrawerPanel: () => document.querySelector<HTMLElement>('[role="dialog"]'),
  }
}

async function flushVueUpdates() {
  for (let tickIndex = 0; tickIndex < 5; tickIndex++) await nextTick()
}

afterEach(() => {
  for (const mountedApp of mountedApps.splice(0)) mountedApp.unmount()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('KSidebar', () => {
  it('renders the groups as labelled lists of links, collapsed by default', () => {
    const { findNavigation, findRow } = mountSidebar()
    const groupLists = findNavigation().querySelectorAll('ul[aria-labelledby]')

    expect(findNavigation().getAttribute('aria-label')).toBe('Main')
    expect(findNavigation().dataset.sidebar).toBe('collapsed')
    expect(groupLists).toHaveLength(2)
    expect(document.getElementById(groupLists[0]!.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe(
      'Dashboards',
    )
    expect(findRow('Overview').getAttribute('href')).toBe('/overview')
    expect(findNavigation().querySelector('#sidebar-logo')).not.toBeNull()
    expect(findNavigation().querySelector('#sidebar-user')).not.toBeNull()
  })

  it('marks the active link as the current page and highlights it', () => {
    const { findRow } = mountSidebar()

    expect(findRow('Overview').getAttribute('aria-current')).toBe('page')
    expect(findRow('Overview').className).toContain('light:bg-stone-950/8')
    expect(findRow('Bills').hasAttribute('aria-current')).toBe(false)
    expect(findRow('Bills').className).toContain('light:hover:bg-stone-950/6')
  })

  it('pins the sidebar open through v-model:opened', async () => {
    const { isOpened, findNavigation } = mountSidebar()

    isOpened.value = true
    await flushVueUpdates()

    expect(findNavigation().dataset.sidebar).toBe('opened')
  })

  it('shows a badge next to the label and a dot on the icon for the collapsed sidebar', () => {
    const { findRow } = mountSidebar()

    expect(findRow('Bills').textContent).toContain('3')
    expect(findRow('Bills').querySelector('[aria-hidden="true"].rounded-full')?.className).toContain('light:bg-red-600')
  })

  it('renders a link without destination as a button that calls onSelect', () => {
    const selectCalendar = vi.fn()
    const sidebarGroups = createSidebarGroups()
    sidebarGroups[0]!.items[2]!.onSelect = selectCalendar
    const { findRow } = mountSidebar({ groups: sidebarGroups })

    findRow('Calendar').click()

    expect(findRow('Calendar').tagName).toBe('BUTTON')
    expect(selectCalendar).toHaveBeenCalledOnce()
  })

  it('opens and closes the sub-links of an entry', async () => {
    const { appRoot, findRow } = mountSidebar()
    const reportsRow = findRow('Reports')

    expect(reportsRow.getAttribute('aria-expanded')).toBe('false')
    expect(appRoot.textContent).not.toContain('Monthly summary')

    reportsRow.click()
    await flushVueUpdates()

    expect(reportsRow.getAttribute('aria-expanded')).toBe('true')
    expect(document.getElementById(reportsRow.getAttribute('aria-controls')!)?.textContent).toContain('Cash flow')

    reportsRow.click()
    await flushVueUpdates()

    expect(reportsRow.getAttribute('aria-expanded')).toBe('false')
  })

  it('opens the sub-links of an entry marked expanded or holding the active page', () => {
    const sidebarGroups = createSidebarGroups()
    sidebarGroups[1]!.items[0]!.items![0]!.active = true
    const { findRow } = mountSidebar({ groups: sidebarGroups })

    expect(findRow('Reports').getAttribute('aria-expanded')).toBe('true')
    expect(findRow('Monthly summary').getAttribute('aria-current')).toBe('page')
    expect(findRow('Reports').className).toContain('group-data-[sidebar=collapsed]/sidebar:light:bg-stone-950/8')
  })

  it('highlights a closed entry that holds the active page', async () => {
    const sidebarGroups = createSidebarGroups()
    sidebarGroups[1]!.items[0]!.items![0]!.active = true
    const { findRow } = mountSidebar({ groups: sidebarGroups })

    findRow('Reports').click()
    await flushVueUpdates()

    expect(findRow('Reports').className).toMatch(/(^| )light:bg-stone-950\/8( |$)/)
  })

  it('resolves and follows `to` links with Vue Router, the router of Nuxt too', async () => {
    const appRouter = await createAppRouter('/bills/2026-11')
    const billsDestination = { path: '/bills', query: { status: 'unpaid' } }
    const sidebarGroups: SidebarGroup[] = [
      {
        items: [
          { label: 'Overview', icon: LayoutGrid, to: '/' },
          { label: 'Bills', icon: Receipt, to: billsDestination },
        ],
      },
    ]
    const { findRow } = mountSidebar({ groups: sidebarGroups }, { appRouter })

    expect(findRow('Bills').getAttribute('href')).toBe(appRouter.resolve(billsDestination).href)
    expect(findRow('Bills').getAttribute('aria-current')).toBe('page')
    expect(findRow('Overview').hasAttribute('aria-current')).toBe(false)

    const plainClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    findRow('Overview').dispatchEvent(plainClick)
    await vi.waitFor(() => expect(appRouter.currentRoute.value.path).toBe('/'))
    await flushVueUpdates()

    expect(plainClick.defaultPrevented).toBe(true)
    expect(findRow('Overview').getAttribute('aria-current')).toBe('page')
    expect(findRow('Bills').hasAttribute('aria-current')).toBe(false)
  })

  it('lets the browser open a `to` link in a new tab', async () => {
    const appRouter = await createAppRouter('/')
    const { findRow } = mountSidebar(
      { groups: [{ items: [{ label: 'Bills', icon: Receipt, to: '/bills' }] }] },
      { appRouter },
    )
    const newTabClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true })

    findRow('Bills').dispatchEvent(newTabClick)
    await flushVueUpdates()

    expect(newTabClick.defaultPrevented).toBe(false)
    expect(appRouter.currentRoute.value.path).toBe('/')
  })

  it('hands `to` links to a link component that takes `to`, like RouterLink', async () => {
    const appRouter = await createAppRouter('/')
    const { findRow } = mountSidebar(
      { groups: [{ items: [{ label: 'Bills', icon: Receipt, to: '/bills' }] }], linkComponent: RouterLink },
      { appRouter },
    )

    expect(findRow('Bills').getAttribute('href')).toBe(appRouter.resolve('/bills').href)

    findRow('Bills').click()
    await vi.waitFor(() => expect(appRouter.currentRoute.value.path).toBe('/bills'))
    await flushVueUpdates()

    expect(findRow('Bills').getAttribute('aria-current')).toBe('page')
  })

  it('navigates with the Link of Inertia and marks the link of the current path', () => {
    const visitPage = vi.spyOn(inertiaRouter, 'visit').mockImplementation(() => {})
    const selectBills = vi.fn()
    const sidebarGroups: SidebarGroup[] = [
      {
        items: [
          { label: 'Overview', icon: LayoutGrid, href: '/' },
          { label: 'Bills', icon: Receipt, href: '/bills', onSelect: selectBills },
        ],
      },
    ]
    const { findRow } = mountSidebar({
      groups: sidebarGroups,
      linkComponent: Link,
      currentPath: '/bills/2026-11?page=2',
    })

    expect(findRow('Bills').tagName).toBe('A')
    expect(findRow('Bills').getAttribute('href')).toBe('/bills')
    expect(findRow('Bills').getAttribute('aria-current')).toBe('page')
    expect(findRow('Overview').hasAttribute('aria-current')).toBe(false)

    const plainClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })
    findRow('Bills').dispatchEvent(plainClick)

    expect(selectBills).toHaveBeenCalledOnce()
    expect(plainClick.defaultPrevented).toBe(true)
    expect(visitPage).toHaveBeenCalledOnce()
    expect(visitPage.mock.calls[0]![0]).toBe('/bills')
  })

  it('leaves new tabs to the browser and lets onSelect cancel an Inertia visit', () => {
    const visitPage = vi.spyOn(inertiaRouter, 'visit').mockImplementation(() => {})
    const sidebarGroups: SidebarGroup[] = [
      {
        items: [
          { label: 'Overview', icon: LayoutGrid, href: '/' },
          {
            label: 'Bills',
            icon: Receipt,
            href: '/bills',
            onSelect: (selectEvent: MouseEvent) => selectEvent.preventDefault(),
          },
        ],
      },
    ]
    const { findRow } = mountSidebar({ groups: sidebarGroups, linkComponent: Link })

    findRow('Overview').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true }),
    )
    findRow('Bills').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))

    expect(visitPage).not.toHaveBeenCalled()
  })

  it('closes the drawer once an Inertia link is chosen', async () => {
    vi.spyOn(inertiaRouter, 'visit').mockImplementation(() => {})
    const { isMobileOpened, findDrawerPanel } = mountSidebar({ mobileOpened: true, linkComponent: Link })
    await flushVueUpdates()

    findDrawerPanel()!.querySelector<HTMLElement>('a[href="/bills"]')!.click()
    await flushVueUpdates()

    expect(isMobileOpened.value).toBe(false)
  })

  it('opens as a drawer on small screens, and closes once a link is chosen', async () => {
    const { isMobileOpened, findDrawerPanel } = mountSidebar({ mobileOpened: true })
    await flushVueUpdates()

    const drawerPanel = findDrawerPanel()!

    expect(drawerPanel.getAttribute('aria-label')).toBe('Main')
    expect(drawerPanel.dataset.sidebar).toBe('opened')
    expect(drawerPanel.querySelector('nav')?.textContent).toContain('Overview')

    drawerPanel.querySelector<HTMLElement>('a[href="/bills"]')!.click()
    await flushVueUpdates()

    expect(isMobileOpened.value).toBe(false)
  })

  it('closes the drawer once the screen is wide enough for the sidebar', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))

    const { isMobileOpened } = mountSidebar({ mobileOpened: true })
    await flushVueUpdates()

    expect(isMobileOpened.value).toBe(false)
  })

  it('lets ui and class replace the classes of the theme', () => {
    const { findNavigation } = mountSidebar({ class: 'shadow-xl', ui: { root: 'w-20' } })

    expect(findNavigation().className).toContain('shadow-xl')
    expect(findNavigation().className).toContain('w-20')
    expect(findNavigation().className).not.toContain('w-(--spacing-sidebar-collapsed-width)')
  })

  it('stays inside its container when contained, without a drawer', () => {
    const { findNavigation, isMobileOpened, findDrawerPanel } = mountSidebar({ contained: true })

    isMobileOpened.value = true

    expect(findNavigation().className).toContain('absolute')
    expect(findNavigation().className).not.toContain('max-md:hidden')
    expect(findDrawerPanel()).toBeNull()
  })

  it('shows and hides links, sub-links and groups as their visible condition changes', async () => {
    const isAdministrator = ref(false)
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp({
      render: () =>
        h(KSidebar, {
          groups: [
            {
              label: 'Dashboards',
              items: [
                { label: 'Overview', icon: LayoutGrid, href: '/overview' },
                { label: 'Bills', icon: Receipt, href: '/bills', visible: isAdministrator.value },
              ],
            },
            {
              label: 'Administration',
              visible: isAdministrator.value,
              items: [{ label: 'Users', icon: CalendarDays, href: '/users' }],
            },
            {
              label: 'Analytics',
              items: [
                {
                  label: 'Reports',
                  icon: ChartColumn,
                  items: [{ label: 'Taxes', href: '/reports/taxes', visible: isAdministrator.value }],
                },
              ],
            },
          ],
        }),
    })
    app.mount(appRoot)
    mountedApps.push(app)

    const readNavigationText = () => appRoot.querySelector('nav')!.textContent ?? ''

    expect(readNavigationText()).toContain('Overview')
    expect(readNavigationText()).not.toContain('Bills')
    expect(readNavigationText()).not.toContain('Administration')
    expect(readNavigationText()).not.toContain('Analytics')
    expect(appRoot.querySelectorAll('nav ul[aria-labelledby]')).toHaveLength(1)

    isAdministrator.value = true
    await flushVueUpdates()

    expect(readNavigationText()).toContain('Bills')
    expect(readNavigationText()).toContain('Users')
    expect(readNavigationText()).toContain('Reports')
  })

  it('keeps the sub-links of an entry open when a link above it hides', async () => {
    const isOverviewVisible = ref(true)
    const appRoot = document.createElement('div')
    document.body.append(appRoot)

    const app = createApp({
      render: () =>
        h(KSidebar, {
          groups: [
            {
              items: [
                { label: 'Overview', icon: LayoutGrid, href: '/overview', visible: isOverviewVisible.value },
                {
                  label: 'Reports',
                  icon: ChartColumn,
                  items: [{ label: 'Monthly summary', href: '/reports/monthly' }],
                },
                { label: 'Exports', icon: Receipt, items: [{ label: 'CSV', href: '/exports/csv' }] },
              ],
            },
          ],
        }),
    })
    app.mount(appRoot)
    mountedApps.push(app)

    const findRowButton = (rowLabel: string) =>
      [...appRoot.querySelectorAll<HTMLButtonElement>('nav button')].find((rowButton) =>
        rowButton.textContent?.trim().startsWith(rowLabel),
      )!

    findRowButton('Reports').click()
    await flushVueUpdates()

    isOverviewVisible.value = false
    await flushVueUpdates()

    expect(findRowButton('Reports').getAttribute('aria-expanded')).toBe('true')
    expect(findRowButton('Exports').getAttribute('aria-expanded')).toBe('false')
  })
})

describe('KSidebarProfile', () => {
  function mountSidebarProfile(profileProps: Record<string, unknown>) {
    const appRoot = document.createElement('div')
    document.body.append(appRoot)
    const app = createApp({ render: () => h(KSidebarProfile, { name: 'Avery Collins', ...profileProps }) })
    app.mount(appRoot)
    mountedApps.push(app)

    return appRoot
  }

  it('opens the profile menu from the profile button', async () => {
    const appRoot = mountSidebarProfile({
      email: 'avery.collins@example.com',
      items: [{ label: 'Log out', color: 'danger' }],
    })
    const profileButton = appRoot.querySelector<HTMLButtonElement>('button')!

    expect(profileButton.getAttribute('aria-haspopup')).toBe('menu')
    expect(profileButton.textContent).toContain('avery.collins@example.com')
    expect(profileButton.textContent).toContain('A')

    profileButton.click()
    await flushVueUpdates()

    expect(document.querySelector('[role="menu"]')?.textContent).toContain('Log out')
  })

  it('shows the profile without a button when there is no menu', () => {
    const appRoot = mountSidebarProfile({ initials: 'AC' })

    expect(appRoot.querySelector('button')).toBeNull()
    expect(appRoot.textContent).toContain('AC')
  })
})
