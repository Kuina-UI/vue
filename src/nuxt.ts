import { addComponent, addImports, addVitePlugin, defineNuxtModule } from '@nuxt/kit'
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtModule({
  meta: {
    name: '@kuina-ui/vue',
    configKey: 'kuina',
    compatibility: { nuxt: '>=4.0.0' },
  },
  async setup() {
    addVitePlugin(tailwindcss())

    const kuinaLibrary = await import('./index')

    const kuinaComponentNames = Object.keys(kuinaLibrary).filter((exportName) => exportName.startsWith('K'))

    for (const kuinaComponentName of kuinaComponentNames) {
      addComponent({ name: kuinaComponentName, export: kuinaComponentName, filePath: '@kuina-ui/vue' })
    }

    const kuinaHelperNames = Object.keys(kuinaLibrary).filter((exportName) => /^(use|define)[A-Z]/.test(exportName))

    addImports(kuinaHelperNames.map((kuinaHelperName) => ({ name: kuinaHelperName, from: '@kuina-ui/vue' })))
  },
})
