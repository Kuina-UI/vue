<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import { computed } from 'vue'
import { KBadge } from '../../elements/badge'
import type { SidebarItem } from './Sidebar.vue'
import { useSidebarContext } from './sidebarContext'

const props = defineProps<{
  sidebarItem: SidebarItem
  sidebarItemKey: string
  subLinksId: string
}>()

const {
  sidebarSlots,
  sidebarUi,
  isSubLinkListExpanded,
  toggleSubLinkList,
  isSidebarLinkActive,
  resolveSidebarLinkHref,
  selectSidebarLink,
} = useSidebarContext()

const hasSubLinks = computed(() => Boolean(props.sidebarItem.items?.length))

const isExpanded = computed(() => hasSubLinks.value && isSubLinkListExpanded(props.sidebarItemKey))

const hasActiveSubLink = computed(() => props.sidebarItem.items?.some(isSidebarLinkActive) ?? false)

const isActive = computed(() => !hasSubLinks.value && isSidebarLinkActive(props.sidebarItem))

const hasBadge = computed(() => props.sidebarItem.badge !== undefined)

const rowHighlight = computed(() => {
  if (isActive.value || (hasActiveSubLink.value && !isExpanded.value)) return 'always'
  if (hasActiveSubLink.value) return 'whenCollapsed'
  return 'never'
})

const rowHref = computed(() => (hasSubLinks.value ? undefined : resolveSidebarLinkHref(props.sidebarItem)))

const rowAttributes = computed(() => {
  if (hasSubLinks.value) {
    return {
      'type': 'button',
      'aria-expanded': isExpanded.value,
      'aria-controls': isExpanded.value ? props.subLinksId : undefined,
    }
  }

  const ariaCurrent = isActive.value ? 'page' : undefined

  return rowHref.value === undefined
    ? { 'type': 'button', 'aria-current': ariaCurrent }
    : { 'href': rowHref.value, 'aria-current': ariaCurrent }
})

const subLinkRows = computed(() =>
  (props.sidebarItem.items ?? []).map((sidebarSubLink) => {
    const subLinkHref = resolveSidebarLinkHref(sidebarSubLink)
    const isSubLinkActive = isSidebarLinkActive(sidebarSubLink)

    return {
      sidebarSubLink,
      tag: subLinkHref === undefined ? 'button' : 'a',
      attributes:
        subLinkHref === undefined
          ? { 'type': 'button', 'aria-current': isSubLinkActive ? 'page' : undefined }
          : { 'href': subLinkHref, 'aria-current': isSubLinkActive ? 'page' : undefined },
      class: sidebarSlots.value.subLink({
        highlight: isSubLinkActive ? 'always' : 'never',
        class: sidebarUi.value?.subLink,
      }),
    }
  }),
)

function selectRow(clickEvent: MouseEvent) {
  if (hasSubLinks.value) toggleSubLinkList(props.sidebarItemKey)
  else selectSidebarLink(clickEvent, props.sidebarItem)
}
</script>

<template>
  <component
    :is="rowHref === undefined ? 'button' : 'a'"
    v-bind="rowAttributes"
    :class="sidebarSlots.link({ highlight: rowHighlight, class: sidebarUi?.link })"
    @click="selectRow"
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
      <component
        :is="subLinkRow.tag"
        v-bind="subLinkRow.attributes"
        :class="subLinkRow.class"
        @click="selectSidebarLink($event, subLinkRow.sidebarSubLink)"
      >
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
