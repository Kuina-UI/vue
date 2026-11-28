import { toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import type { MaskOptions } from '../types/mask'
import { useMask } from './useMask'

/** Keep a field's masked and unmasked models in sync with what is typed through its mask. */
export function useMaskedFieldModel(
  maskOptions: MaybeRefOrGetter<MaskOptions | undefined>,
  fieldValue: Ref<string | undefined>,
  unmaskedFieldValue: Ref<string | undefined>,
) {
  const { maskedValue, unmaskedValue, setMaskedValue, applyMaskOnInput } = useMask(
    () => toValue(maskOptions) ?? '',
    fieldValue.value ?? unmaskedFieldValue.value ?? '',
  )

  watch(fieldValue, (nextFieldValue) => {
    if (toValue(maskOptions) && nextFieldValue !== maskedValue.value) setMaskedValue(nextFieldValue ?? '')
  })

  watch(unmaskedFieldValue, (nextUnmaskedValue) => {
    if (toValue(maskOptions) && nextUnmaskedValue !== unmaskedValue.value) setMaskedValue(nextUnmaskedValue ?? '')
  })

  function updateMaskedFieldValue(inputEvent: Event) {
    applyMaskOnInput(inputEvent)
    fieldValue.value = maskedValue.value
    unmaskedFieldValue.value = unmaskedValue.value
  }

  return { maskedValue, updateMaskedFieldValue }
}
