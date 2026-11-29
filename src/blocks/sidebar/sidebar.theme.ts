import { tv, type VariantProps } from '../../shared/utils/tv'

const highlightedRow = 'light:bg-stone-950/8 dark:bg-stone-200/16'
const hoverableRow = 'light:hover:bg-stone-950/6 dark:hover:bg-stone-200/12'
const shownWhenExpanded = 'opacity-0 transition-opacity sidebar-expanded:opacity-100'
const sidebarSurface = 'rounded-3xl border border-line px-2.5 backdrop-blur-xl light:bg-white/70 dark:bg-stone-700/50'
const rowBase =
  'flex w-full cursor-pointer items-center gap-x-2 rounded-lg px-3 text-start outline-primary focus-visible:outline-2 focus-visible:-outline-offset-2'

export const sidebarTheme = tv({
  slots: {
    root: `group/sidebar peer inset-y-(--spacing-page-gutter) start-(--spacing-page-gutter) z-40 flex w-(--spacing-sidebar-collapsed-width) flex-col ${sidebarSurface} transition-[width] duration-200 ease-out sidebar-expanded:w-64 2xl:sidebar-expanded:w-72`,
    drawerLayer: 'md:hidden',
    drawerPanel: `group/sidebar inset-y-(--spacing-page-gutter) start-(--spacing-page-gutter) w-64 max-w-[calc(100%-0.75rem)] ${sidebarSurface}`,
    drawerNavigation: 'flex min-h-0 flex-1 flex-col',
    header: 'shrink-0 px-2 py-5',
    body: 'flex min-h-0 flex-1 scroll-edge-fade scrollbar-none flex-col gap-y-3 overflow-x-hidden overflow-y-auto',
    group: 'flex flex-col gap-y-1',
    groupLabel: 'relative px-2 text-xs font-medium text-muted',
    groupDivider: 'absolute start-3 top-1/2 h-px w-4.5 bg-line transition-opacity sidebar-expanded:opacity-0',
    groupLabelText: `block truncate ${shownWhenExpanded}`,
    list: 'flex flex-col gap-y-1 text-sm leading-8 font-medium',
    link: rowBase,
    linkIconWrapper: 'relative flex shrink-0',
    linkIcon: 'size-4.5 stroke-[1.5px]',
    linkBadgeDot: 'absolute -end-0.5 -top-0.5 size-2 rounded-full transition-opacity sidebar-expanded:opacity-0',
    linkLabel: `min-w-0 flex-1 truncate ${shownWhenExpanded}`,
    linkBadge: `flex shrink-0 ${shownWhenExpanded}`,
    expandIcon: 'size-4 shrink-0 -rotate-90 opacity-0 transition sidebar-expanded:opacity-100 rtl:rotate-90',
    subLinks: 'ms-5 mt-1 hidden flex-col gap-y-1 border-s border-line ps-1 group-data-[sidebar=opened]/sidebar:flex',
    subLink: `${rowBase} font-normal`,
    subLinkLabel: 'min-w-0 flex-1 truncate',
    footer: 'flex shrink-0 flex-col py-5',
  },
  variants: {
    contained: {
      true: { root: 'absolute' },
      false: { root: 'fixed max-md:hidden' },
    },
    hasHeader: {
      true: '',
      false: { body: 'pt-2.5' },
    },
    hasFooter: {
      true: '',
      false: { body: 'pb-2.5' },
    },
    highlight: {
      always: { link: highlightedRow, subLink: highlightedRow },
      whenCollapsed: {
        link: `group-data-[sidebar=collapsed]/sidebar:light:bg-stone-950/8 group-data-[sidebar=collapsed]/sidebar:dark:bg-stone-200/16 ${hoverableRow}`,
      },
      never: { link: hoverableRow, subLink: hoverableRow },
    },
    expanded: {
      true: { expandIcon: 'group-data-[sidebar=opened]/sidebar:rotate-0' },
      false: '',
    },
    badgeColor: {
      gray: { linkBadgeDot: 'light:bg-stone-500 dark:bg-stone-400' },
      secondary: { linkBadgeDot: 'bg-secondary' },
      success: { linkBadgeDot: 'light:bg-green-600 dark:bg-green-400' },
      warning: { linkBadgeDot: 'light:bg-orange-600 dark:bg-orange-400' },
      danger: { linkBadgeDot: 'light:bg-red-600 dark:bg-red-400' },
      info: { linkBadgeDot: 'light:bg-blue-600 dark:bg-blue-400' },
      discovery: { linkBadgeDot: 'light:bg-purple-600 dark:bg-purple-400' },
    },
  },
  defaultVariants: {
    contained: false,
    hasHeader: false,
    hasFooter: false,
    highlight: 'never',
    expanded: false,
    badgeColor: 'gray',
  },
})

export type SidebarThemeVariants = VariantProps<typeof sidebarTheme>

export type SidebarSlotName = keyof ReturnType<typeof sidebarTheme>
