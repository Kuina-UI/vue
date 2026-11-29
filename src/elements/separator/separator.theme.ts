import { tv } from '../../shared/utils/tv'

export const separatorTheme = tv({
  slots: {
    root: 'flex w-full items-center gap-x-3',
    line: 'h-px flex-1 bg-line',
    label: 'text-[12px] uppercase',
  },
})

export type SeparatorSlotName = keyof ReturnType<typeof separatorTheme>
