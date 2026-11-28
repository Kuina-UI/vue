import { tv as createVariantTheme } from 'tailwind-variants'

export type { ClassNameValue, VariantProps } from 'tailwind-variants'

const rememberedResultLimit = 500

function isRememberableValue(variantValue: unknown, depth = 0): boolean {
  if (variantValue === undefined || variantValue === null) return true
  if (typeof variantValue === 'string' || typeof variantValue === 'boolean') return true
  if (typeof variantValue === 'number') return Number.isFinite(variantValue)
  if (Array.isArray(variantValue)) {
    return depth < 4 && variantValue.every((nestedValue) => isRememberableValue(nestedValue, depth + 1))
  }

  return false
}

function createResultKey(callArguments: unknown[]) {
  if (callArguments.length > 1) return undefined

  const [variantSelection = {}] = callArguments

  if (typeof variantSelection !== 'object' || variantSelection === null) return undefined
  if (Object.getPrototypeOf(variantSelection) !== Object.prototype) return undefined
  if (!Object.values(variantSelection).every((variantValue) => isRememberableValue(variantValue))) return undefined

  return JSON.stringify(variantSelection)
}

/** Keep the result of each variant selection, so the same classes are never merged twice. */
function rememberResults<Result>(computeResult: (...callArguments: unknown[]) => Result) {
  const rememberedResults = new Map<string, Result>()

  return (...callArguments: unknown[]) => {
    const resultKey = createResultKey(callArguments)

    if (resultKey === undefined) return computeResult(...callArguments)
    if (rememberedResults.has(resultKey)) return rememberedResults.get(resultKey) as Result
    if (rememberedResults.size >= rememberedResultLimit) rememberedResults.clear()

    const computedResult = computeResult(...callArguments)

    rememberedResults.set(resultKey, computedResult)
    return computedResult
  }
}

function rememberSlotResults(themeResult: unknown) {
  if (typeof themeResult !== 'object' || themeResult === null) return themeResult

  return Object.fromEntries(
    Object.entries(themeResult).map(([slotName, slotFunction]) => [
      slotName,
      typeof slotFunction === 'function' ? rememberResults(slotFunction) : slotFunction,
    ]),
  )
}

/** Build a theme with tailwind-variants, remembering the classes of each variant selection and each slot. */
export const tv = ((...themeArguments: Parameters<typeof createVariantTheme>) => {
  const variantTheme = createVariantTheme(...themeArguments)
  const rememberThemeResult = rememberResults((...callArguments) =>
    rememberSlotResults((variantTheme as (...variantArguments: unknown[]) => unknown)(...callArguments)),
  )

  return new Proxy(variantTheme, {
    apply: (_themeFunction, _thisArgument, callArguments: unknown[]) => rememberThemeResult(...callArguments),
  })
}) as typeof createVariantTheme
