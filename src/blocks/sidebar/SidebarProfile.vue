<script lang="ts">
import type { MenuEntry } from '../../components/menu'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { SidebarProfileSlotName } from './sidebar-profile.theme'

export interface SidebarProfileProps {
  name: string
  email?: string
  initials?: string
  imageUrl?: string
  items?: MenuEntry[]
  menuLabel?: string
  ui?: Partial<Record<SidebarProfileSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { Ellipsis } from '@lucide/vue'
import { computed } from 'vue'
import { KMenu } from '../../components/menu'
import { sidebarProfileTheme } from './sidebar-profile.theme'
import SidebarProfileIdentity from './SidebarProfileIdentity.vue'

const props = withDefaults(defineProps<SidebarProfileProps>(), {
  items: () => [],
})

const isMenuOpen = defineModel<boolean>('open', { default: false })

const hasMenu = computed(() => props.items.length > 0)

const avatarInitials = computed(() => props.initials || props.name.charAt(0).toUpperCase())

const sidebarProfileSlots = computed(() => sidebarProfileTheme({ hasMenu: hasMenu.value }))
</script>

<template>
  <KMenu
    v-if="hasMenu"
    v-model:open="isMenuOpen"
    :label="menuLabel ?? name"
    :items="items"
    side="top"
    align="start"
    :class="sidebarProfileSlots.root({ class: [ui?.root, props.class] })"
  >
    <template #trigger="{ triggerAttributes }">
      <button type="button" v-bind="triggerAttributes" :class="sidebarProfileSlots.base({ class: ui?.base })">
        <SidebarProfileIdentity
          :name="name"
          :email="email"
          :avatar-initials="avatarInitials"
          :image-url="imageUrl"
          :sidebar-profile-slots="sidebarProfileSlots"
          :ui="ui"
        />
        <Ellipsis aria-hidden="true" :class="sidebarProfileSlots.menuIcon({ class: ui?.menuIcon })" />
      </button>
    </template>
  </KMenu>

  <div v-else :class="sidebarProfileSlots.root({ class: [ui?.root, props.class] })">
    <div :class="sidebarProfileSlots.base({ class: ui?.base })">
      <SidebarProfileIdentity
        :name="name"
        :email="email"
        :avatar-initials="avatarInitials"
        :image-url="imageUrl"
        :sidebar-profile-slots="sidebarProfileSlots"
        :ui="ui"
      />
    </div>
  </div>
</template>
