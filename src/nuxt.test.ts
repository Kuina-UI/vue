import { addComponent, addImports, addVitePlugin } from '@nuxt/kit'
import { describe, expect, it, vi } from 'vitest'
import * as kuinaLibrary from './index'
import kuinaNuxtModule from './nuxt'

vi.mock('@nuxt/kit', () => ({
  addComponent: vi.fn(),
  addImports: vi.fn(),
  addVitePlugin: vi.fn(),
  defineNuxtModule: (moduleDefinition: unknown) => moduleDefinition,
}))

vi.mock('@tailwindcss/vite', () => ({ default: () => 'tailwind-vite-plugin' }))

async function setUpKuinaModule() {
  const moduleDefinition = kuinaNuxtModule as unknown as { setup: () => Promise<void> }
  await moduleDefinition.setup()
}

describe('Kuina Nuxt module', () => {
  it('adds the Tailwind CSS Vite plugin', async () => {
    await setUpKuinaModule()

    expect(addVitePlugin).toHaveBeenCalledWith('tailwind-vite-plugin')
  })

  it('registers every Kuina component from the package', async () => {
    await setUpKuinaModule()

    const kuinaComponentNames = Object.keys(kuinaLibrary).filter((exportName) => exportName.startsWith('K'))

    expect(kuinaComponentNames).toContain('KMenu')
    for (const kuinaComponentName of kuinaComponentNames) {
      expect(addComponent).toHaveBeenCalledWith({
        name: kuinaComponentName,
        export: kuinaComponentName,
        filePath: '@kuina-ui/vue',
      })
    }
  })

  it('auto-imports every Kuina composable and define helper from the package', async () => {
    await setUpKuinaModule()

    expect(addImports).toHaveBeenCalledWith([
      { name: 'useConfirm', from: '@kuina-ui/vue' },
      { name: 'useToast', from: '@kuina-ui/vue' },
      { name: 'useMask', from: '@kuina-ui/vue' },
      { name: 'useOverlay', from: '@kuina-ui/vue' },
      { name: 'useRowSelection', from: '@kuina-ui/vue' },
      { name: 'useShortcuts', from: '@kuina-ui/vue' },
      { name: 'useSlidingThumb', from: '@kuina-ui/vue' },
      { name: 'useTableRows', from: '@kuina-ui/vue' },
      { name: 'defineTableColumns', from: '@kuina-ui/vue' },
      { name: 'defineTableColumnTypes', from: '@kuina-ui/vue' },
    ])
  })
})
