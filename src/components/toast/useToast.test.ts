import { afterEach, describe, expect, it, vi } from 'vitest'
import { useToast, useToastQueue } from './useToast'

const toast = useToast()
const { shownToasts, pendingToastAnnouncements } = useToastQueue()

function findShownToast(toastId: string | number) {
  return shownToasts.find((shownToast) => shownToast.id === toastId)
}

afterEach(() => {
  toast.dismiss()
  pendingToastAnnouncements.splice(0)
  vi.restoreAllMocks()
})

describe('useToast', () => {
  it('warns when no overlay host is there to show the toasts', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

    toast('Budget saved')

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('<KOverlayHost />'))
  })

  it('shows a toast from a title or from options, and returns its id', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const savedToastId = toast('Budget saved', { description: 'Groceries now has a $450.00 monthly limit.' })
    const sentToastId = toast({ title: 'Payment sent', color: 'success' })

    expect(findShownToast(savedToastId)?.options).toMatchObject({
      title: 'Budget saved',
      description: 'Groceries now has a $450.00 monthly limit.',
    })
    expect(findShownToast(sentToastId)?.options).toMatchObject({ title: 'Payment sent', color: 'success' })
    expect(savedToastId).not.toBe(sentToastId)
  })

  it('sets the color or the loading state with its shortcuts', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(findShownToast(toast.success('Payment sent'))?.options.color).toBe('success')
    expect(findShownToast(toast.warning('Card expires soon'))?.options.color).toBe('warning')
    expect(findShownToast(toast.caution('Unusual activity'))?.options.color).toBe('caution')
    expect(findShownToast(toast.danger('Payment failed'))?.options.color).toBe('danger')
    expect(findShownToast(toast.info('Exchange rates updated'))?.options.color).toBe('info')
    expect(findShownToast(toast.discovery('New: budget insights'))?.options.color).toBe('discovery')
    expect(findShownToast(toast.loading('Syncing accounts…'))?.options.loading).toBe(true)
  })

  it('updates the toast that has the same id instead of adding another one', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    toast.loading('Uploading receipts', { id: 'receipts-upload', progress: 10 })
    toast({ id: 'receipts-upload', title: 'Uploading receipts', progress: 60 })

    const uploadToasts = shownToasts.filter((shownToast) => shownToast.id === 'receipts-upload')

    expect(uploadToasts).toHaveLength(1)
    expect(uploadToasts[0]?.options).toMatchObject({ progress: 60, loading: true })
    expect(uploadToasts[0]?.timerRunId).toBe(1)
  })

  it('tells whether an update reached a toast that is still shown', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const syncToastId = toast.loading('Syncing accounts…')

    expect(toast.update(syncToastId, { title: 'Accounts synced', loading: false })).toBe(true)
    expect(findShownToast(syncToastId)?.options.title).toBe('Accounts synced')

    toast.dismiss(syncToastId)

    expect(toast.update(syncToastId, { title: 'Too late' })).toBe(false)
  })

  it('tells why a toast was dismissed', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const handleDismiss = vi.fn()

    const deletedToastId = toast('Transaction deleted', { onDismiss: handleDismiss })
    toast.dismiss(deletedToastId)

    expect(handleDismiss).toHaveBeenCalledWith('code')
    expect(findShownToast(deletedToastId)).toBeUndefined()
  })

  it('follows a promise from loading to success', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const exportToastId = toast.promise(Promise.resolve(42), {
      loading: 'Exporting transactions…',
      success: (exportedCount) => ({ title: 'Export ready', description: `${exportedCount} transactions exported.` }),
      error: 'Export failed',
    })

    expect(findShownToast(exportToastId)?.options).toMatchObject({ title: 'Exporting transactions…', loading: true })

    await Promise.resolve()

    expect(findShownToast(exportToastId)?.options).toMatchObject({
      title: 'Export ready',
      description: '42 transactions exported.',
      color: 'success',
      loading: false,
    })
  })

  it('follows a promise from loading to an error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const exportToastId = toast.promise(() => Promise.reject(new Error('Network down')), {
      loading: 'Exporting transactions…',
      success: 'Export ready',
      error: (exportError) => ({ title: 'Export failed', description: (exportError as Error).message }),
    })

    await Promise.resolve()
    await Promise.resolve()

    expect(findShownToast(exportToastId)?.options).toMatchObject({
      title: 'Export failed',
      description: 'Network down',
      color: 'danger',
      loading: false,
    })
  })

  it('leaves a promise toast closed when it was dismissed while loading', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const exportToastId = toast.promise(Promise.resolve(), {
      loading: 'Exporting transactions…',
      success: 'Export ready',
      error: 'Export failed',
    })

    toast.dismiss(exportToastId)
    await Promise.resolve()

    expect(findShownToast(exportToastId)).toBeUndefined()
  })

  it('announces the title and the description, right away for dangers', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    toast.success('Payment sent', { description: '$1,250.00 is on its way to Jordan Reyes.' })
    toast.danger('Payment failed')

    expect(pendingToastAnnouncements.map(({ text, priority }) => ({ text, priority }))).toEqual([
      { text: 'Payment sent. $1,250.00 is on its way to Jordan Reyes.', priority: 'polite' },
      { text: 'Payment failed', priority: 'assertive' },
    ])
  })
})
