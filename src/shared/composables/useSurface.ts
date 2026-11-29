import { computed, inject, type InjectionKey, type MaybeRefOrGetter, provide, toValue } from 'vue'
import type { Surface } from '../types/surface'

const surfaceKey: InjectionKey<() => Surface> = Symbol('surface')

/** Tell the fields inside a component which surface they sit on, so their floating labels cut the border with it. */
export function provideSurface(surface: MaybeRefOrGetter<Surface>) {
  provide(surfaceKey, () => toValue(surface))
}

/** Read the surface a field sits on: its own prop, then the closest component that provides one, then the page. */
export function useSurface(ownSurface: () => Surface | undefined) {
  const readProvidedSurface = inject(surfaceKey, () => 'canvas' as const)

  return computed(() => ownSurface() ?? readProvidedSurface())
}
