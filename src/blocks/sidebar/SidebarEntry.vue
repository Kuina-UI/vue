<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import { KBadge } from '../../elements/badge'
import type { SidebarItem, SidebarSubLink } from './Sidebar.vue'
import { type SidebarLinkElement, useSidebarContext } from './sidebarContext'

const props = defineProps<{
  sidebarItem: SidebarItem
  sidebarItemKey: string
  visibleSubLinks: SidebarSubLink[]
  subLinksId: string
}>()

const {
  sidebarSlots,
  sidebarUi,
  isSubLinkListExpanded,
  toggleSubLinkList,
  isSidebarLinkActive,
  resolveSidebarLinkElement,
} = useSidebarContext()

const hasSubLinks = computed(() => props.visibleSubLinks.length > 0)

const isExpanded = computed(() => hasSubLinks.value && isSubLinkListExpanded(props.sidebarItemKey))

const hasActiveSubLink = computed(() => props.visibleSubLinks.some(isSidebarLinkActive))

const isActive = computed(() => !hasSubLinks.value && isSidebarLinkActive(props.sidebarItem))

const hasBadge = computed(() => props.sidebarItem.badge !== undefined)

const rowHighlight = computed(() => {
  if (isActive.value || (hasActiveSubLink.value && !isExpanded.value)) return 'always'
  if (hasActiveSubLink.value) return 'whenCollapsed'
  return 'never'
})

const rowElement = computed<SidebarLinkElement>(() => {
  if (!hasSubLinks.value) return resolveSidebarLinkElement(props.sidebarItem)

  return {
    tag: 'button',
    attributes: {
      'type': 'button',
      'aria-expanded': isExpanded.value,
      'aria-controls': isExpanded.value ? props.subLinksId : undefined,
      'onClick': () => toggleSubLinkList(props.sidebarItemKey),
    },
  }
})

const subLinkRows = computed(() =>
  props.visibleSubLinks.map((sidebarSubLink) => ({
    sidebarSubLink,
    element: resolveSidebarLinkElement(sidebarSubLink),
    class: sidebarSlots.value.subLink({
      highlight: isSidebarLinkActive(sidebarSubLink) ? 'always' : 'never',
      class: sidebarUi.value?.subLink,
    }),
  })),
)
</script>

<template>
  <component
    :is="rowElement.tag"
    v-bind="rowElement.attributes"
    :class="sidebarSlots.link({ highlight: rowHighlight, class: sidebarUi?.link })"
  >
    <span :class="sidebarSlots.linkIconWrapper({ class: sidebarUi?.linkIconWrapper })">
      <component :is="sidebarItem.icon" :class="sidebarSlots.linkIcon({ class: sidebarUi?.linkIcon })" />
      <span
        v-if="hasBadge"
        aria-hidden="true"
        :class="sidebarSlots.linkBadgeDot({ badgeColor: sidebarItem.badgeColor, class: sidebarUi?.linkBadgeDot })"
      />
    </span>
    <span :class="sidebarSlots.linkLabel({ class: sidebarUi?.linkLabel })">{{ sidebarItem.label }}</span>
    <span v-if="hasBadge" :class="sidebarSlots.linkBadge({ class: sidebarUi?.linkBadge })">
      <KBadge :label="String(sidebarItem.badge)" :color="sidebarItem.badgeColor" pill />
    </span>
    <ChevronDown
      v-if="hasSubLinks"
      aria-hidden="true"
      :class="sidebarSlots.expandIcon({ expanded: isExpanded, class: sidebarUi?.expandIcon })"
    />
  </component>

  <ul v-if="isExpanded" :id="subLinksId" :class="sidebarSlots.subLinks({ class: sidebarUi?.subLinks })">
    <li v-for="(subLinkRow, subLinkIndex) in subLinkRows" :key="subLinkIndex">
      <component :is="subLinkRow.element.tag" v-bind="subLinkRow.element.attributes" :class="subLinkRow.class">
        <span :class="sidebarSlots.subLinkLabel({ class: sidebarUi?.subLinkLabel })">
          {{ subLinkRow.sidebarSubLink.label }}
        </span>
        <KBadge
          v-if="subLinkRow.sidebarSubLink.badge !== undefined"
          :label="String(subLinkRow.sidebarSubLink.badge)"
          :color="subLinkRow.sidebarSubLink.badgeColor"
          pill
        />
      </component>
    </li>
  </ul>
</template>
