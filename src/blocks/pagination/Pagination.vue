<script lang="ts">
import type { ClassNameValue } from '../../shared/utils/tv'
import type { PaginationSlotName } from './pagination.theme'

export interface PaginationProps {
  totalRowCount?: number
  pageCount?: number
  rowsPerPageOptions?: number[]
  disabled?: boolean
  label?: string
  rowsPerPageLabel?: string
  pageLabel?: string
  pageCountLabel?: (pageCount: number) => string
  previousLabel?: string
  nextLabel?: string
  ui?: Partial<Record<PaginationSlotName, ClassNameValue>>
  class?: ClassNameValue
}
</script>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, shallowRef, useId, watch } from 'vue'
import { KSelect } from '../../components/select'
import { KButton } from '../../elements/button'
import { KInput } from '../../elements/input'
import { useKuinaLabel } from '../../shared/composables/useKuinaLabel'
import { createShortcutHandler } from '../../shared/utils/createShortcutHandler'
import { paginationTheme } from './pagination.theme'

const props = withDefaults(defineProps<PaginationProps>(), {
  rowsPerPageOptions: () => [5, 10, 25, 50, 100],
})

const page = defineModel<number>('page', { default: 1 })
const rowsPerPage = defineModel<number>('rowsPerPage', { default: 10 })

const pageCountId = useId()

const resolvedLabel = useKuinaLabel('pagination.label', () => props.label)
const resolvedRowsPerPageLabel = useKuinaLabel('pagination.rowsPerPage', () => props.rowsPerPageLabel)
const resolvedPageLabel = useKuinaLabel('pagination.page', () => props.pageLabel)
const resolvedPageCountLabel = useKuinaLabel('pagination.pageCount', () => props.pageCountLabel)
const resolvedPreviousLabel = useKuinaLabel('pagination.previous', () => props.previousLabel)
const resolvedNextLabel = useKuinaLabel('pagination.next', () => props.nextLabel)

const paginationSlots = computed(() => paginationTheme())

const resolvedPageCount = computed(() =>
  Math.max(1, props.pageCount ?? Math.ceil((props.totalRowCount ?? 0) / rowsPerPage.value)),
)

const currentPage = computed(() => Math.min(Math.max(page.value, 1), resolvedPageCount.value))

const rowsPerPageSelectOptions = computed(() =>
  props.rowsPerPageOptions.map((rowsPerPageOption) => ({ value: rowsPerPageOption, label: String(rowsPerPageOption) })),
)

const typedPage = shallowRef(String(currentPage.value))

watch(currentPage, (shownPage) => {
  typedPage.value = String(shownPage)
})

function goToPage(requestedPage: number) {
  const nextPage = Math.min(Math.max(Math.round(requestedPage), 1), resolvedPageCount.value)

  typedPage.value = String(nextPage)
  if (nextPage !== page.value) page.value = nextPage
}

function goToTypedPage() {
  const requestedPage = Number(typedPage.value)

  if (typedPage.value.trim() === '' || !Number.isFinite(requestedPage)) {
    typedPage.value = String(currentPage.value)
    return
  }

  goToPage(requestedPage)
}

const handlePageInputKeys = createShortcutHandler({
  enter: goToTypedPage,
  arrowup: () => goToPage(currentPage.value + 1),
  arrowdown: () => goToPage(currentPage.value - 1),
})

function changeRowsPerPage(nextRowsPerPage: number | undefined) {
  if (nextRowsPerPage === undefined) return

  const firstShownRowIndex = (currentPage.value - 1) * rowsPerPage.value

  rowsPerPage.value = nextRowsPerPage
  page.value = Math.floor(firstShownRowIndex / nextRowsPerPage) + 1
}
</script>

<template>
  <nav :aria-label="resolvedLabel" :class="paginationSlots.root({ class: [ui?.root, props.class] })">
    <div v-if="rowsPerPageOptions.length" :class="paginationSlots.rowsPerPage({ class: ui?.rowsPerPage })">
      <span aria-hidden="true" :class="paginationSlots.rowsPerPageLabel({ class: ui?.rowsPerPageLabel })">
        {{ resolvedRowsPerPageLabel }}
      </span>
      <KSelect
        :model-value="rowsPerPage"
        :label="resolvedRowsPerPageLabel"
        :options="rowsPerPageSelectOptions"
        :disabled="disabled"
        :pill="false"
        :block="false"
        :ui="{ base: 'rounded-sm' }"
        size="xs"
        @update:model-value="changeRowsPerPage"
      />
    </div>

    <div :class="paginationSlots.controls({ class: ui?.controls })">
      <KButton
        :label="resolvedPreviousLabel"
        :leading-icon="ChevronLeft"
        :disabled="disabled || currentPage <= 1"
        :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
        variant="ghost"
        size="sm"
        @click="goToPage(currentPage - 1)"
      />

      <div :class="paginationSlots.pageField({ class: ui?.pageField })">
        <KInput
          v-model="typedPage"
          :aria-label="resolvedPageLabel"
          :aria-describedby="pageCountId"
          :disabled="disabled"
          :pill="false"
          :ui="{ root: 'rounded-sm' }"
          :class="paginationSlots.pageInput({ class: ui?.pageInput })"
          inputmode="numeric"
          size="xs"
          align="center"
          @keydown="handlePageInputKeys"
          @blur="goToTypedPage"
        />
        <span :id="pageCountId" :class="paginationSlots.pageCount({ class: ui?.pageCount })">
          {{ resolvedPageCountLabel(resolvedPageCount) }}
        </span>
      </div>

      <KButton
        :label="resolvedNextLabel"
        :trailing-icon="ChevronRight"
        :disabled="disabled || currentPage >= resolvedPageCount"
        :ui="{ trailingIcon: 'rtl:-scale-x-100' }"
        variant="ghost"
        size="sm"
        @click="goToPage(currentPage + 1)"
      />
    </div>
  </nav>
</template>
