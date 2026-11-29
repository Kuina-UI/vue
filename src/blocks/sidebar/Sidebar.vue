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
  onSelect?: (selectEvent: MouseEvent) => void
}

export interface SidebarItem extends SidebarSubLink {
  icon: Component
  items?: SidebarSubLink[]
  expanded?: boolean
}

export interface SidebarGroup {
  label?: string
  items: SidebarItem[]
}

export interface SidebarProps {
  groups: SidebarGroup[]
  label?: string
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
import SidebarContent from './SidebarContent.vue'
import { sidebarContextKey } from './sidebarContext'
import { sidebarTheme } from './sidebar.theme'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<SidebarProps>(), {
  label: 'Main',
  contained: false,
})

const isOpened = defineModel<boolean>('opened', { default: false })
const isMobileOpened = defineModel<boolean>('mobileOpened', { default: false })

const slots = defineSlots<SidebarSlots>()
const sidebarAttributes = useAttrs()
const { resolveLinkHref, isLinkDestinationCurrent, followLinkWithRouter } = useAppRouter()
const expandedSidebarItemKeys = shallowRef(new Set<string>())
let desktopScreenQuery: MediaQueryList | undefined

const sidebarSlots = computed(() =>
  sidebarTheme({
    contained: props.contained,
    hasHeader: Boolean(slots.header),
    hasFooter: Boolean(slots.footer),
  }),
)

const sidebarGroups = computed(() => props.groups)

const sidebarUi = computed(() => props.ui)

const drawerUi = computed(() => ({
  layer: sidebarSlots.value.drawerLayer({ class: props.ui?.drawerLayer }),
  panel: sidebarSlots.value.drawerPanel({ class: props.ui?.drawerPanel }),
}))

function isSidebarLinkActive(sidebarLink: SidebarSubLink) {
  return sidebarLink.active ?? isLinkDestinationCurrent(sidebarLink)
}

function resolveSidebarLinkHref(sidebarLink: SidebarSubLink) {
  return resolveLinkHref(sidebarLink)
}

function selectSidebarLink(clickEvent: MouseEvent, sidebarLink: SidebarSubLink) {
  sidebarLink.onSelect?.(clickEvent)
  followLinkWithRouter(clickEvent, sidebarLink)
  isMobileOpened.value = false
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
  props.groups.flatMap((sidebarGroup, groupIndex) =>
    sidebarGroup.items
      .map((sidebarItem, itemIndex) => ({ sidebarItem, sidebarItemKey: `${groupIndex}-${itemIndex}` }))
      .filter(
        ({ sidebarItem }) =>
          sidebarItem.items?.length && (sidebarItem.expanded || sidebarItem.items.some(isSidebarLinkActive)),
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
  sidebarGroups,
  isSubLinkListExpanded,
  toggleSubLinkList,
  isSidebarLinkActive,
  resolveSidebarLinkHref,
  selectSidebarLink,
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
    :aria-label="label"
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
    :aria-label="label"
    data-sidebar="opened"
    :ui="drawerUi"
  >
    <template #content>
      <nav :aria-label="label" :class="sidebarSlots.drawerNavigation({ class: ui?.drawerNavigation })">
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
