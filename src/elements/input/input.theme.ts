import { tv, type VariantProps } from '../../shared/utils/tv'

interface InputSizeScale {
  height: string
  fontSize: string
  corners: string
  contentGap: string
  leadingGutter: string
  trailingGutter: string
  pillLeadingGutter: string
  pillTrailingGutter: string
  iconSize: string
  leadingAdornmentOffset: string
  trailingAdornmentOffset: string
  clearButtonSize: string
  clearIconSize: string
  clearButtonOffset: string
  pillClearButtonOffset: string
  opticalStartOffset: string
  opticalEndOffset: string
}

interface InputAppearance {
  surface: string
  interaction: string
  invalidSurface: string
}

const inputSizeScales = {
  '3xs': {
    height: 'h-5.5',
    fontSize: 'text-xs',
    corners: 'rounded-md',
    contentGap: 'gap-1',
    leadingGutter: 'ps-2',
    trailingGutter: 'pe-2',
    pillLeadingGutter: 'ps-2.75',
    pillTrailingGutter: 'pe-2.75',
    iconSize: 'size-3.5',
    leadingAdornmentOffset: '-ms-px',
    trailingAdornmentOffset: '-me-px',
    clearButtonSize: 'size-3.5',
    clearIconSize: 'size-3',
    clearButtonOffset: '-me-1',
    pillClearButtonOffset: '-me-1.75',
    opticalStartOffset: '-ms-2',
    opticalEndOffset: '-me-2',
  },
  '2xs': {
    height: 'h-6',
    fontSize: 'text-xs',
    corners: 'rounded-md',
    contentGap: 'gap-1',
    leadingGutter: 'ps-2',
    trailingGutter: 'pe-2',
    pillLeadingGutter: 'ps-2.75',
    pillTrailingGutter: 'pe-2.75',
    iconSize: 'size-4',
    leadingAdornmentOffset: '-ms-px',
    trailingAdornmentOffset: '-me-px',
    clearButtonSize: 'size-4',
    clearIconSize: 'size-3',
    clearButtonOffset: '-me-1',
    pillClearButtonOffset: '-me-1.75',
    opticalStartOffset: '-ms-2',
    opticalEndOffset: '-me-2',
  },
  'xs': {
    height: 'h-6.5',
    fontSize: 'text-sm',
    corners: 'rounded-md',
    contentGap: 'gap-1.5',
    leadingGutter: 'ps-2',
    trailingGutter: 'pe-2',
    pillLeadingGutter: 'ps-2.75',
    pillTrailingGutter: 'pe-2.75',
    iconSize: 'size-4',
    leadingAdornmentOffset: '-ms-px',
    trailingAdornmentOffset: '-me-px',
    clearButtonSize: 'size-4.5',
    clearIconSize: 'size-3.5',
    clearButtonOffset: '-me-1',
    pillClearButtonOffset: '-me-1.75',
    opticalStartOffset: '-ms-2',
    opticalEndOffset: '-me-2',
  },
  'sm': {
    height: 'h-7',
    fontSize: 'text-sm',
    corners: 'rounded-lg',
    contentGap: 'gap-2',
    leadingGutter: 'ps-2.5',
    trailingGutter: 'pe-2.5',
    pillLeadingGutter: 'ps-3.25',
    pillTrailingGutter: 'pe-3.25',
    iconSize: 'size-4',
    leadingAdornmentOffset: '-ms-px',
    trailingAdornmentOffset: '-me-px',
    clearButtonSize: 'size-4.5',
    clearIconSize: 'size-3.5',
    clearButtonOffset: '-me-1.25',
    pillClearButtonOffset: '-me-2',
    opticalStartOffset: '-ms-2.5',
    opticalEndOffset: '-me-2.5',
  },
  'md': {
    height: 'h-8',
    fontSize: 'text-sm',
    corners: 'rounded-lg',
    contentGap: 'gap-2',
    leadingGutter: 'ps-3',
    trailingGutter: 'pe-3',
    pillLeadingGutter: 'ps-4',
    pillTrailingGutter: 'pe-4',
    iconSize: 'size-4.5',
    leadingAdornmentOffset: '-ms-0.5',
    trailingAdornmentOffset: '-me-0.5',
    clearButtonSize: 'size-5.5',
    clearIconSize: 'size-3.5',
    clearButtonOffset: '-me-1.75',
    pillClearButtonOffset: '-me-2.75',
    opticalStartOffset: '-ms-3',
    opticalEndOffset: '-me-3',
  },
  'lg': {
    height: 'h-9',
    fontSize: 'text-sm',
    corners: 'rounded-lg',
    contentGap: 'gap-2',
    leadingGutter: 'ps-3',
    trailingGutter: 'pe-3',
    pillLeadingGutter: 'ps-4',
    pillTrailingGutter: 'pe-4',
    iconSize: 'size-4.5',
    leadingAdornmentOffset: '-ms-0.5',
    trailingAdornmentOffset: '-me-0.5',
    clearButtonSize: 'size-5.5',
    clearIconSize: 'size-3.5',
    clearButtonOffset: '-me-1.25',
    pillClearButtonOffset: '-me-2.25',
    opticalStartOffset: '-ms-3',
    opticalEndOffset: '-me-3',
  },
  'xl': {
    height: 'h-10',
    fontSize: 'text-base',
    corners: 'rounded-[10px]',
    contentGap: 'gap-2.5',
    leadingGutter: 'ps-3.5',
    trailingGutter: 'pe-3.5',
    pillLeadingGutter: 'ps-4.75',
    pillTrailingGutter: 'pe-4.75',
    iconSize: 'size-4.5',
    leadingAdornmentOffset: '-ms-0.5',
    trailingAdornmentOffset: '-me-0.5',
    clearButtonSize: 'size-6',
    clearIconSize: 'size-4',
    clearButtonOffset: '-me-1.5',
    pillClearButtonOffset: '-me-2.75',
    opticalStartOffset: '-ms-3.5',
    opticalEndOffset: '-me-3.5',
  },
  '2xl': {
    height: 'h-11',
    fontSize: 'text-base',
    corners: 'rounded-xl',
    contentGap: 'gap-2.5',
    leadingGutter: 'ps-4',
    trailingGutter: 'pe-4',
    pillLeadingGutter: 'ps-5.25',
    pillTrailingGutter: 'pe-5.25',
    iconSize: 'size-5',
    leadingAdornmentOffset: '-ms-1',
    trailingAdornmentOffset: '-me-1',
    clearButtonSize: 'size-6',
    clearIconSize: 'size-4',
    clearButtonOffset: '-me-1.5',
    pillClearButtonOffset: '-me-2.75',
    opticalStartOffset: '-ms-4',
    opticalEndOffset: '-me-4',
  },
  '3xl': {
    height: 'h-12',
    fontSize: 'text-base',
    corners: 'rounded-xl',
    contentGap: 'gap-2.5',
    leadingGutter: 'ps-4',
    trailingGutter: 'pe-4',
    pillLeadingGutter: 'ps-5.25',
    pillTrailingGutter: 'pe-5.25',
    iconSize: 'size-5',
    leadingAdornmentOffset: '-ms-1',
    trailingAdornmentOffset: '-me-1',
    clearButtonSize: 'size-6',
    clearIconSize: 'size-4',
    clearButtonOffset: '-me-1',
    pillClearButtonOffset: '-me-2.25',
    opticalStartOffset: '-ms-4',
    opticalEndOffset: '-me-4',
  },
  '4xl': {
    height: 'h-14',
    fontSize: 'text-base',
    corners: 'rounded-2xl',
    contentGap: 'gap-3',
    leadingGutter: 'ps-4.5',
    trailingGutter: 'pe-4.5',
    pillLeadingGutter: 'ps-6',
    pillTrailingGutter: 'pe-6',
    iconSize: 'size-5',
    leadingAdornmentOffset: '-ms-1',
    trailingAdornmentOffset: '-me-1',
    clearButtonSize: 'size-7',
    clearIconSize: 'size-4.5',
    clearButtonOffset: '-me-1',
    pillClearButtonOffset: '-me-2.5',
    opticalStartOffset: '-ms-4.5',
    opticalEndOffset: '-me-4.5',
  },
} satisfies Record<string, InputSizeScale>

const inputAppearances = {
  outline: {
    surface: 'inset-ring inset-ring-line',
    interaction:
      'light:not-has-[input:focus]:hover:inset-ring-stone-950/20 dark:not-has-[input:focus]:hover:inset-ring-white/20 has-[input:focus]:inset-ring-primary',
    invalidSurface: 'inset-ring light:inset-ring-red-600 dark:inset-ring-red-500',
  },
  soft: {
    surface: 'light:bg-stone-950/8 dark:bg-stone-200/12',
    interaction: 'has-[input:focus]:inset-ring has-[input:focus]:inset-ring-primary',
    invalidSurface:
      'inset-ring light:bg-stone-950/8 light:inset-ring-red-600 dark:bg-stone-200/12 dark:inset-ring-red-500',
  },
} satisfies Record<string, InputAppearance>

type InputSizeName = keyof typeof inputSizeScales
type InputAppearanceName = keyof typeof inputAppearances

const inputSizeNames = Object.keys(inputSizeScales) as InputSizeName[]
const inputAppearanceNames = Object.keys(inputAppearances) as InputAppearanceName[]

function createSizeVariant(sizeScale: InputSizeScale) {
  return {
    root: [sizeScale.height, sizeScale.fontSize, sizeScale.contentGap],
    leadingIcon: sizeScale.iconSize,
    trailingIcon: sizeScale.iconSize,
    clearButton: sizeScale.clearButtonSize,
    clearIcon: sizeScale.clearIconSize,
  }
}

function createShapeCompounds(sizeName: InputSizeName) {
  const sizeScale: InputSizeScale = inputSizeScales[sizeName]

  return [true, false].flatMap((pill) => {
    const leadingGutter = pill ? sizeScale.pillLeadingGutter : sizeScale.leadingGutter
    const trailingGutter = pill ? sizeScale.pillTrailingGutter : sizeScale.trailingGutter

    return [
      { size: sizeName, pill, class: { root: pill ? 'rounded-full' : sizeScale.corners } },
      { size: sizeName, pill, hasLeadingAdornment: true, class: { root: leadingGutter } },
      { size: sizeName, pill, hasLeadingAdornment: false, class: { base: leadingGutter } },
      { size: sizeName, pill, hasTrailingAdornment: true, class: { root: trailingGutter } },
      { size: sizeName, pill, hasTrailingAdornment: false, class: { base: trailingGutter } },
      {
        size: sizeName,
        pill,
        class: { clearButton: pill ? sizeScale.pillClearButtonOffset : sizeScale.clearButtonOffset },
      },
    ]
  })
}

function createAdornmentOffsetCompounds(sizeName: InputSizeName) {
  const sizeScale: InputSizeScale = inputSizeScales[sizeName]

  return [
    {
      size: sizeName,
      class: { leadingIcon: sizeScale.leadingAdornmentOffset, leading: sizeScale.leadingAdornmentOffset },
    },
    {
      size: sizeName,
      hasClearButton: false,
      class: { trailingIcon: sizeScale.trailingAdornmentOffset, trailing: sizeScale.trailingAdornmentOffset },
    },
    { size: sizeName, opticallyAlign: 'start', class: { root: sizeScale.opticalStartOffset } },
    { size: sizeName, opticallyAlign: 'end', class: { root: sizeScale.opticalEndOffset } },
  ] as const
}

function createAppearanceCompounds(appearanceName: InputAppearanceName) {
  const appearance: InputAppearance = inputAppearances[appearanceName]

  return [
    {
      variant: appearanceName,
      invalid: true,
      class: { root: [appearance.invalidSurface, 'light:selection:bg-red-500/16 dark:selection:bg-red-400/16'] },
    },
    { variant: appearanceName, invalid: false, disabled: true, class: { root: appearance.surface } },
    {
      variant: appearanceName,
      invalid: false,
      disabled: false,
      class: { root: [appearance.surface, appearance.interaction] },
    },
  ] as const
}

const inputSizeVariants = Object.fromEntries(
  inputSizeNames.map((sizeName) => [sizeName, createSizeVariant(inputSizeScales[sizeName])]),
) as Record<InputSizeName, ReturnType<typeof createSizeVariant>>

export const inputTheme = tv({
  slots: {
    root: 'flex w-full items-center transition-[color,box-shadow,background-color]',
    base: 'block h-full w-full min-w-0 rounded-[inherit] bg-transparent outline-hidden placeholder:text-muted disabled:cursor-not-allowed',
    leading: 'flex shrink-0 items-center',
    leadingIcon: 'shrink-0 text-muted',
    trailing: 'flex shrink-0 items-center',
    trailingIcon: 'shrink-0 text-muted',
    clearButton:
      'flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-primary transition-colors focus-visible:outline-2 light:bg-stone-950/8 light:hover:bg-stone-950/12 dark:bg-stone-200/12 dark:hover:bg-stone-200/16',
    clearIcon: '',
  },
  variants: {
    size: inputSizeVariants,
    variant: {
      outline: '',
      soft: '',
    },
    pill: {
      true: '',
      false: '',
    },
    align: {
      start: { base: 'text-start' },
      center: { base: 'text-center' },
      end: { base: 'text-end' },
    },
    type: {
      text: '',
      email: '',
      password: '',
      search: { base: '[&::-webkit-search-cancel-button]:appearance-none' },
      tel: '',
      url: '',
      number: {
        base: '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
      },
    },
    opticallyAlign: {
      start: '',
      end: '',
    },
    hasLeadingAdornment: {
      true: '',
      false: '',
    },
    hasTrailingAdornment: {
      true: '',
      false: '',
    },
    hasClearButton: {
      true: '',
      false: '',
    },
    invalid: {
      true: '',
      false: '',
    },
    disabled: {
      true: { root: 'cursor-not-allowed opacity-50' },
      false: { root: 'cursor-text' },
    },
  },
  compoundVariants: [
    ...inputSizeNames.flatMap(createShapeCompounds),
    ...inputSizeNames.flatMap(createAdornmentOffsetCompounds),
    ...inputAppearanceNames.flatMap(createAppearanceCompounds),
  ],
  defaultVariants: {
    size: 'md',
    variant: 'outline',
    pill: true,
    align: 'start',
    type: 'text',
    hasLeadingAdornment: false,
    hasTrailingAdornment: false,
    hasClearButton: false,
    invalid: false,
    disabled: false,
  },
})

export type InputThemeVariants = VariantProps<typeof inputTheme>

export type InputSlotName = keyof ReturnType<typeof inputTheme>
