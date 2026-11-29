<script setup lang="ts">
import { useId } from 'vue'
import SidebarEntry from './SidebarEntry.vue'
import { useSidebarContext } from './sidebarContext'

defineSlots<{
  header?: () => unknown
  footer?: () => unknown
}>()

const { sidebarSlots, sidebarUi, sidebarGroups } = useSidebarContext()

const sidebarContentId = useId()
</script>

<template>
  <div v-if="$slots.header" :class="sidebarSlots.header({ class: sidebarUi?.header })">
    <slot name="header" />
  </div>

  <div :class="sidebarSlots.body({ class: sidebarUi?.body })">
    <div
      v-for="(sidebarGroup, groupIndex) in sidebarGroups"
      :key="groupIndex"
      :class="sidebarSlots.group({ class: sidebarUi?.group })"
    >
      <div v-if="sidebarGroup.label" :class="sidebarSlots.groupLabel({ class: sidebarUi?.groupLabel })">
        <span
          v-if="groupIndex > 0"
          aria-hidden="true"
          :class="sidebarSlots.groupDivider({ class: sidebarUi?.groupDivider })"
        />
        <span
          :id="`${sidebarContentId}-group-${groupIndex}`"
          :class="sidebarSlots.groupLabelText({ class: sidebarUi?.groupLabelText })"
        >
          {{ sidebarGroup.label }}
        </span>
      </div>
      <ul
        :aria-labelledby="sidebarGroup.label ? `${sidebarContentId}-group-${groupIndex}` : undefined"
        :class="sidebarSlots.list({ class: sidebarUi?.list })"
      >
        <li v-for="(sidebarItem, itemIndex) in sidebarGroup.items" :key="itemIndex">
          <SidebarEntry
            :sidebar-item="sidebarItem"
            :sidebar-item-key="`${groupIndex}-${itemIndex}`"
            :sub-links-id="`${sidebarContentId}-links-${groupIndex}-${itemIndex}`"
          />
        </li>
      </ul>
    </div>
  </div>

  <div v-if="$slots.footer" :class="sidebarSlots.footer({ class: sidebarUi?.footer })">
    <slot name="footer" />
  </div>
</template>
