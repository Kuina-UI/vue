<script setup lang="ts">
import { useId } from 'vue'
import SidebarEntry from './SidebarEntry.vue'
import { useSidebarContext } from './sidebarContext'

defineSlots<{
  header?: () => unknown
  footer?: () => unknown
}>()

const { sidebarSlots, sidebarUi, visibleSidebarGroups } = useSidebarContext()

const sidebarContentId = useId()
</script>

<template>
  <div v-if="$slots.header" :class="sidebarSlots.header({ class: sidebarUi?.header })">
    <slot name="header" />
  </div>

  <div :class="sidebarSlots.body({ class: sidebarUi?.body })">
    <div
      v-for="(visibleGroup, shownGroupIndex) in visibleSidebarGroups"
      :key="visibleGroup.groupKey"
      :class="sidebarSlots.group({ class: sidebarUi?.group })"
    >
      <div v-if="visibleGroup.sidebarGroup.label" :class="sidebarSlots.groupLabel({ class: sidebarUi?.groupLabel })">
        <span
          v-if="shownGroupIndex > 0"
          aria-hidden="true"
          :class="sidebarSlots.groupDivider({ class: sidebarUi?.groupDivider })"
        />
        <span
          :id="`${sidebarContentId}-group-${visibleGroup.groupKey}`"
          :class="sidebarSlots.groupLabelText({ class: sidebarUi?.groupLabelText })"
        >
          {{ visibleGroup.sidebarGroup.label }}
        </span>
      </div>
      <ul
        :aria-labelledby="
          visibleGroup.sidebarGroup.label ? `${sidebarContentId}-group-${visibleGroup.groupKey}` : undefined
        "
        :class="sidebarSlots.list({ class: sidebarUi?.list })"
      >
        <li v-for="visibleItem in visibleGroup.visibleItems" :key="visibleItem.sidebarItemKey">
          <SidebarEntry
            :sidebar-item="visibleItem.sidebarItem"
            :sidebar-item-key="visibleItem.sidebarItemKey"
            :visible-sub-links="visibleItem.visibleSubLinks"
            :sub-links-id="`${sidebarContentId}-links-${visibleItem.sidebarItemKey}`"
          />
        </li>
      </ul>
    </div>
  </div>

  <div v-if="$slots.footer" :class="sidebarSlots.footer({ class: sidebarUi?.footer })">
    <slot name="footer" />
  </div>
</template>
