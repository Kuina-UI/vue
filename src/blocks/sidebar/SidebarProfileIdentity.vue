<script setup lang="ts">
import { KAvatar } from '../../elements/avatar'
import type { ClassNameValue } from '../../shared/utils/tv'
import type { sidebarProfileTheme, SidebarProfileSlotName } from './sidebar-profile.theme'

defineProps<{
  name: string
  email?: string
  avatarInitials: string
  imageUrl?: string
  sidebarProfileSlots: ReturnType<typeof sidebarProfileTheme>
  ui?: Partial<Record<SidebarProfileSlotName, ClassNameValue>>
}>()
</script>

<template>
  <KAvatar
    :initials="avatarInitials"
    :image-url="imageUrl"
    color="primary"
    variant="solid"
    :class="sidebarProfileSlots.avatar({ class: ui?.avatar })"
  />
  <span :class="sidebarProfileSlots.text({ class: ui?.text })">
    <span :class="sidebarProfileSlots.name({ class: ui?.name })">{{ name }}</span>
    <span v-if="email" :class="sidebarProfileSlots.email({ class: ui?.email })">{{ email }}</span>
  </span>
</template>
