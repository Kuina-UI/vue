import { useOverlay } from '../../shared/composables/useOverlay'
import ConfirmDialog, { type ConfirmOptions } from './ConfirmDialog.vue'

/** Ask the user to confirm an action in a small modal, resolving with true only when they confirm it. */
export function useConfirm() {
  const confirmDialog = useOverlay(ConfirmDialog)

  return async function confirm(confirmOptions: ConfirmOptions) {
    return (await confirmDialog.open(confirmOptions)) === true
  }
}
