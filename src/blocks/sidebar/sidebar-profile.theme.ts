import { tv, type VariantProps } from '../../shared/utils/tv'

const shownWhenExpanded = 'opacity-0 transition-opacity sidebar-expanded:opacity-100'

export const sidebarProfileTheme = tv({
  slots: {
    root: 'flex w-full',
    base: 'flex w-full items-center gap-2 overflow-hidden rounded-full px-1.5 text-start',
    avatar: '',
    text: `min-w-0 flex-1 ${shownWhenExpanded}`,
    name: 'block truncate text-xs leading-4 font-medium',
    email: 'block truncate text-xs leading-4 text-muted',
    menuIcon: `size-4 shrink-0 ${shownWhenExpanded}`,
  },
  variants: {
    hasMenu: {
      true: { base: 'cursor-pointer outline-primary focus-visible:outline-2' },
      false: '',
    },
  },
  defaultVariants: {
    hasMenu: false,
  },
})

export type SidebarProfileThemeVariants = VariantProps<typeof sidebarProfileTheme>

export type SidebarProfileSlotName = keyof ReturnType<typeof sidebarProfileTheme>
