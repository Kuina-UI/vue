import {
  type AllowedComponentProps,
  type Component,
  markRaw,
  onBeforeUnmount,
  onMounted,
  reactive,
  shallowReactive,
  type VNodeProps,
} from 'vue'
import { warnInDevelopment } from '../utils/warnInDevelopment'

type PropsOfComponent<OverlayComponent> = OverlayComponent extends new (...constructorArguments: never[]) => {
  $props: infer ComponentProps
}
  ? ComponentProps
  : OverlayComponent extends (componentProps: infer ComponentProps, ...setupArguments: never[]) => unknown
    ? ComponentProps
    : Record<string, unknown>

type HostBoundPropName = 'open' | 'onUpdate:open' | 'onClose' | 'onAfterClose'

export type OverlayProps<OverlayComponent> = Omit<
  PropsOfComponent<OverlayComponent>,
  HostBoundPropName | keyof VNodeProps | keyof AllowedComponentProps
>

export type OverlayCloseValue<OverlayComponent> =
  PropsOfComponent<OverlayComponent> extends { onClose?: (...closeArguments: infer CloseArguments) => unknown }
    ? CloseArguments extends []
      ? undefined
      : CloseArguments[0]
    : unknown

type OverlayOpenArguments<OverlayComponent> =
  Partial<OverlayProps<OverlayComponent>> extends OverlayProps<OverlayComponent>
    ? [overlayProps?: OverlayProps<OverlayComponent>]
    : [overlayProps: OverlayProps<OverlayComponent>]

export interface ShownOverlay {
  id: number
  component: Component
  props: Record<string, unknown>
  isOpen: boolean
  settle: (closeValue: unknown) => void
}

const shownOverlays = shallowReactive<ShownOverlay[]>([])
let nextOverlayId = 0
let mountedHostCount = 0

function closeOverlay(shownOverlay: ShownOverlay, closeValue?: unknown) {
  shownOverlay.isOpen = false
  shownOverlay.settle(closeValue)
}

function removeOverlay(shownOverlay: ShownOverlay) {
  const overlayIndex = shownOverlays.indexOf(shownOverlay)

  if (overlayIndex >= 0) shownOverlays.splice(overlayIndex, 1)
}

/** Give the overlay host the overlays opened from code, and what it needs to close and remove them. */
export function useOverlayHost() {
  onMounted(() => {
    mountedHostCount++
  })

  onBeforeUnmount(() => {
    mountedHostCount--
  })

  return { shownOverlays, closeOverlay, removeOverlay }
}

/** Open a modal or a drawer component from code, and wait for the value it closes with. */
export function useOverlay<OverlayComponent extends Component>(overlayComponent: OverlayComponent) {
  const rawOverlayComponent = markRaw(overlayComponent as Component)
  let latestOverlay: ShownOverlay | undefined

  function open(
    ...[overlayProps]: OverlayOpenArguments<OverlayComponent>
  ): Promise<OverlayCloseValue<OverlayComponent> | undefined> {
    if (mountedHostCount === 0) {
      warnInDevelopment('useOverlay shows its components in <KOverlayHost />: add it once at the root of your app.')
    }

    return new Promise((resolveClose) => {
      const openedOverlay: ShownOverlay = reactive({
        id: nextOverlayId++,
        component: rawOverlayComponent,
        props: { ...(overlayProps as Record<string, unknown> | undefined) },
        isOpen: true,
        settle: (closeValue: unknown) => resolveClose(closeValue as OverlayCloseValue<OverlayComponent>),
      })

      latestOverlay = openedOverlay
      shownOverlays.push(openedOverlay)
    })
  }

  function close(closeValue?: OverlayCloseValue<OverlayComponent>) {
    if (latestOverlay) closeOverlay(latestOverlay, closeValue)
  }

  return { open, close }
}
