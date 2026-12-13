<script lang="ts">
import type { Component } from 'vue'
import type { BadgeProps } from '../../elements/badge'
import type { RouteTarget } from '../../shared/types/link'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { SidebarSlotName } from './sidebar.theme'

export interface SidebarSubLink {
  label: string
  href?: string
  to?: RouteTarget
  active?: boolean
  badge?: string | number
  badgeColor?: BadgeProps['color']
  visible?: boolean
  onSelect?: (selectEvent: MouseEvent) => void
}

export interface SidebarItem extends SidebarSubLink {
  icon: Component
  items?: SidebarSubLink[]
  expanded?: boolean
}

export interface SidebarGroup {
  label?: string
  visible?: boolean
  items: SidebarItem[]
}

export interface SidebarProps {
  groups: SidebarGroup[]
  label?: string
  linkComponent?: Component
  currentPath?: string
  contained?: boolean
  ui?: Partial<Record<SidebarSlotName, ClassNameValue>>
  class?: ClassNameValue
}

export interface SidebarSlots {
  header?: () => unknown
  footer?: () => unknown
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, shallowRef, useAttrs, watch } from 'vue'
import { KDrawer } from '../../components/dialog'
import { useAppRouter } from '../../shared/composables/useAppRouter'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import { matchesCurrentPath } from '../../shared/utils/matchesCurrentPath'
import SidebarContent from './SidebarContent.vue'
import { sidebarContextKey } from './sidebarContext'
import { sidebarTheme } from './sidebar.theme'
import { keepVisibleSidebarGroups } from './sidebarVisibility'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SidebarProps>(), {
  contained: false,
})

const isOpened = defineModel<boolean>('opened', { default: false })
const isMobileOpened = defineModel<boolean>('mobileOpened', { default: false })

const slots = defineSlots<SidebarSlots>()
const sidebarAttributes = useAttrs()
const { resolveLinkHref, isLinkDestinationCurrent, followLinkWithRouter } = useAppRouter()
const expandedSidebarItemKeys = shallowRef(new Set<string>())
const resolvedLabel = useKuinaLabel('sidebar.label', () => props.label)
let desktopScreenQuery: MediaQueryList | undefined

const sidebarSlots = computed(() =>
  sidebarTheme({
    contained: props.contained,
    hasHeader: Boolean(slots.header),
    hasFooter: Boolean(slots.footer),
  }),
)

const visibleSidebarGroups = computed(() => keepVisibleSidebarGroups(props.groups))

const sidebarUi = computed(() => props.ui)

const drawerUi = computed(() => ({
  layer: sidebarSlots.value.drawerLayer({ class: props.ui?.drawerLayer }),
  panel: sidebarSlots.value.drawerPanel({ class: props.ui?.drawerPanel }),
}))

function isSidebarLinkActive(sidebarLink: SidebarSubLink) {
  if (sidebarLink.active !== undefined) return sidebarLink.active
  if (sidebarLink.to !== undefined) return isLinkDestinationCurrent(sidebarLink)

  return Boolean(props.currentPath && sidebarLink.href && matchesCurrentPath(sidebarLink.href, props.currentPath))
}

function selectSidebarLink(clickEvent: MouseEvent, sidebarLink: SidebarSubLink) {
  sidebarLink.onSelect?.(clickEvent)
  if (!props.linkComponent) followLinkWithRouter(clickEvent, sidebarLink)
  isMobileOpened.value = false
}

function resolveSidebarLinkElement(sidebarLink: SidebarSubLink) {
  const ariaCurrent = isSidebarLinkActive(sidebarLink) ? 'page' : undefined
  const selectLink = (clickEvent: MouseEvent) => selectSidebarLink(clickEvent, sidebarLink)

  if (sidebarLink.href === undefined && sidebarLink.to === undefined) {
    return { tag: 'button', attributes: { 'type': 'button', 'aria-current': ariaCurrent, 'onClick': selectLink } }
  }

  if (props.linkComponent) {
    const linkDestination = sidebarLink.to === undefined ? { href: sidebarLink.href } : { to: sidebarLink.to }

    return {
      tag: props.linkComponent,
      attributes: { ...linkDestination, 'aria-current': ariaCurrent, 'onClickCapture': selectLink },
    }
  }

  return {
    tag: 'a',
    attributes: { 'href': resolveLinkHref(sidebarLink), 'aria-current': ariaCurrent, 'onClickCapture': selectLink },
  }
}

function isSubLinkListExpanded(sidebarItemKey: string) {
  return expandedSidebarItemKeys.value.has(sidebarItemKey)
}

function toggleSubLinkList(sidebarItemKey: string) {
  const nextExpandedKeys = new Set(expandedSidebarItemKeys.value)

  if (nextExpandedKeys.has(sidebarItemKey)) nextExpandedKeys.delete(sidebarItemKey)
  else nextExpandedKeys.add(sidebarItemKey)

  expandedSidebarItemKeys.value = nextExpandedKeys
}

const sidebarItemKeysToExpand = computed(() =>
  visibleSidebarGroups.value.flatMap((visibleGroup) =>
    visibleGroup.visibleItems
      .filter(
        ({ sidebarItem, visibleSubLinks }) =>
          visibleSubLinks.length > 0 && (sidebarItem.expanded || visibleSubLinks.some(isSidebarLinkActive)),
      )
      .map(({ sidebarItemKey }) => sidebarItemKey),
  ),
)

watch(
  sidebarItemKeysToExpand,
  (sidebarItemKeys) => {
    if (sidebarItemKeys.every((sidebarItemKey) => expandedSidebarItemKeys.value.has(sidebarItemKey))) return

    expandedSidebarItemKeys.value = new Set([...expandedSidebarItemKeys.value, ...sidebarItemKeys])
  },
  { immediate: true },
)

provide(sidebarContextKey, {
  sidebarSlots,
  sidebarUi,
  visibleSidebarGroups,
  isSubLinkListExpanded,
  toggleSubLinkList,
  isSidebarLinkActive,
  resolveSidebarLinkElement,
})

function closeMobileSidebarOnDesktop(screenQueryChange: MediaQueryListEvent | MediaQueryList) {
  if (screenQueryChange.matches) isMobileOpened.value = false
}

onMounted(() => {
  desktopScreenQuery = window.matchMedia?.('(min-width: 48rem)')
  if (!desktopScreenQuery) return

  closeMobileSidebarOnDesktop(desktopScreenQuery)
  desktopScreenQuery.addEventListener('change', closeMobileSidebarOnDesktop)
})

onBeforeUnmount(() => {
  desktopScreenQuery?.removeEventListener('change', closeMobileSidebarOnDesktop)
})
</script>

<template>
  <nav
    v-bind="sidebarAttributes"
    :aria-label="resolvedLabel"
    :data-sidebar="isOpened ? 'opened' : 'collapsed'"
    :class="sidebarSlots.root({ class: [ui?.root, props.class] })"
  >
    <SidebarContent>
      <template v-if="slots.header" #header>
        <slot name="header" />
      </template>
      <template v-if="slots.footer" #footer>
        <slot name="footer" />
      </template>
    </SidebarContent>
  </nav>

  <KDrawer
    v-if="!contained"
    v-model:open="isMobileOpened"
    side="start"
    size="sm"
    inset
    :aria-label="resolvedLabel"
    data-sidebar="opened"
    :ui="drawerUi"
  >
    <template #content>
      <nav :aria-label="resolvedLabel" :class="sidebarSlots.drawerNavigation({ class: ui?.drawerNavigation })">
        <SidebarContent>
          <template v-if="slots.header" #header>
            <slot name="header" />
          </template>
          <template v-if="slots.footer" #footer>
            <slot name="footer" />
          </template>
        </SidebarContent>
      </nav>
    </template>
  </KDrawer>
</template>
