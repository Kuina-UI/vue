import { tv, type VariantProps } from '../../shared/utils/tv'
import { dialogTheme } from './dialog.theme'

type DrawerSide = 'end' | 'start' | 'bottom' | 'top'

const drawerEdges: Record<DrawerSide, { panel: string; panelHidden: string }> = {
  end: { panel: 'inset-y-0 end-0 w-full border-s', panelHidden: 'translate-x-full rtl:-translate-x-full' },
  start: { panel: 'inset-y-0 start-0 w-full border-e', panelHidden: '-translate-x-full rtl:translate-x-full' },
  bottom: {
    panel: 'inset-x-0 bottom-0 max-h-[calc(100%-6rem)] rounded-t-2xl border-t',
    panelHidden: 'translate-y-full',
  },
  top: { panel: 'inset-x-0 top-0 max-h-[calc(100%-6rem)] rounded-b-2xl border-b', panelHidden: '-translate-y-full' },
}

const insetDrawerEdges: Record<DrawerSide, { panel: string; panelHidden: string }> = {
  end: {
    panel: 'inset-y-2 end-2 w-[calc(100%-1rem)] rounded-2xl border',
    panelHidden: 'translate-x-[calc(100%+0.5rem)] rtl:translate-x-[calc(-100%-0.5rem)]',
  },
  start: {
    panel: 'inset-y-2 start-2 w-[calc(100%-1rem)] rounded-2xl border',
    panelHidden: 'translate-x-[calc(-100%-0.5rem)] rtl:translate-x-[calc(100%+0.5rem)]',
  },
  bottom: {
    panel: 'inset-x-2 bottom-2 max-h-[calc(100%-6rem)] rounded-2xl border',
    panelHidden: 'translate-y-[calc(100%+0.5rem)]',
  },
  top: {
    panel: 'inset-x-2 top-2 max-h-[calc(100%-6rem)] rounded-2xl border',
    panelHidden: 'translate-y-[calc(-100%-0.5rem)]',
  },
}

const panelWidths = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
  xl: 'max-w-2xl',
} as const

export const drawerTheme = tv({
  extend: dialogTheme,
  slots: {
    panel: 'border-line shadow-lg',
    panelEntering: 'duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
    panelLeaving: 'duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]',
    handle: 'mx-auto h-1.5 w-12 shrink-0 rounded-full light:bg-stone-950/15 dark:bg-white/20',
    body: 'overscroll-contain',
  },
  variants: {
    side: {
      end: { handle: 'mt-3' },
      start: { handle: 'mt-3' },
      bottom: { handle: 'mt-3' },
      top: { handle: 'mb-3' },
    },
    size: {
      sm: '',
      md: '',
      lg: '',
      xl: '',
    },
    inset: {
      true: '',
      false: '',
    },
    swipeable: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    ...Object.entries(drawerEdges).map(([side, edgeClasses]) => ({
      side: side as DrawerSide,
      inset: false,
      class: edgeClasses,
    })),
    ...Object.entries(insetDrawerEdges).map(([side, edgeClasses]) => ({
      side: side as DrawerSide,
      inset: true,
      class: edgeClasses,
    })),
    ...Object.entries(panelWidths).map(([size, panelWidth]) => ({
      side: ['end', 'start'] as DrawerSide[],
      size: size as keyof typeof panelWidths,
      class: { panel: panelWidth },
    })),
    { side: ['end', 'start'] as DrawerSide[], swipeable: true, class: { panel: 'touch-pan-y', body: 'touch-pan-y' } },
    {
      side: 'bottom',
      swipeable: true,
      class: { panel: 'touch-pan-x', body: 'touch-pan-x touch-pan-down data-scrolled:touch-pan-y' },
    },
    { side: 'top', swipeable: true, class: { panel: 'touch-pan-x' } },
  ],
  defaultVariants: {
    side: 'end',
    size: 'md',
    inset: false,
    swipeable: true,
  },
})

export type DrawerThemeVariants = VariantProps<typeof drawerTheme>

export type DrawerSlotName = keyof ReturnType<typeof drawerTheme>
