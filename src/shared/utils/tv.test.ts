import { tv as createVariantTheme } from 'tailwind-variants'
import { describe, expect, it } from 'vitest'
import { tv } from './tv'

const badgeThemeConfig = {
  slots: { base: 'inline-flex rounded-full px-2', label: 'truncate' },
  variants: {
    size: { sm: { base: 'text-xs' }, md: { base: 'text-sm' } },
    color: { gray: { base: 'bg-stone-100' }, red: { base: 'bg-red-100' } },
  },
  defaultVariants: { size: 'md', color: 'gray' },
} as const

describe('tv', () => {
  it('gives the same classes as tailwind-variants and keeps the user classes winning', () => {
    const rememberingTheme = tv(badgeThemeConfig)
    const plainTheme = createVariantTheme(badgeThemeConfig)

    expect(rememberingTheme({ size: 'sm' }).base({ class: 'rounded-none' })).toBe(
      plainTheme({ size: 'sm' }).base({ class: 'rounded-none' }),
    )
    expect(rememberingTheme().base({ class: 'rounded-none' })).not.toContain('rounded-full')
  })

  it('remembers the slots of each variant selection', () => {
    const badgeTheme = tv(badgeThemeConfig)
    const firstSlots = badgeTheme({ size: 'sm', color: 'red' })

    expect(badgeTheme({ size: 'sm', color: 'red' })).toBe(firstSlots)
    expect(badgeTheme({ size: 'md', color: 'red' })).not.toBe(firstSlots)
    expect(firstSlots.base({ class: ['shadow', undefined] })).toBe(firstSlots.base({ class: ['shadow', undefined] }))
  })

  it('keeps the theme properties and still works with arguments it cannot remember', () => {
    const badgeTheme = tv(badgeThemeConfig)
    const variantSelection = Object.create(null) as Record<string, string>

    variantSelection.size = 'sm'

    expect(Object.keys(badgeTheme.variants.color)).toEqual(['gray', 'red'])
    expect(badgeTheme(variantSelection).base()).toContain('text-xs')
  })

  it('lets a user class replace a class that reads a Kuina spacing variable', () => {
    const sidebarTheme = tv({
      base: 'inset-y-(--spacing-page-gutter) start-(--spacing-page-gutter) w-(--spacing-sidebar-collapsed-width)',
    })

    expect(sidebarTheme({ class: 'inset-y-0 start-0 w-20' })).toBe('inset-y-0 start-0 w-20')
  })
})
