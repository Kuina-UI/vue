import { getCurrentInstance } from 'vue'
import type { LinkDestination, RouteTarget } from '../types/link'
import { warnInDevelopment } from '../utils/warnInDevelopment'

interface AppRouter {
  resolve: (routeTarget: RouteTarget) => { href: string; path: string }
  push: (routeTarget: RouteTarget) => unknown
  currentRoute: { value: { path: string } }
}

function isOpenedElsewhere(clickEvent: MouseEvent) {
  return clickEvent.metaKey || clickEvent.ctrlKey || clickEvent.shiftKey || clickEvent.altKey || clickEvent.button !== 0
}

/** Follow `to` links with the Vue Router of the app, the one Nuxt uses too, without depending on it. */
export function useAppRouter() {
  const appRouter = getCurrentInstance()?.appContext.config.globalProperties.$router as AppRouter | undefined

  function resolveLinkHref(linkDestination: LinkDestination) {
    if (linkDestination.to === undefined) return linkDestination.href
    if (appRouter) return appRouter.resolve(linkDestination.to).href

    warnInDevelopment('A link has a `to` but the app has no Vue Router: give it an `href` instead.')
    return typeof linkDestination.to === 'string' ? linkDestination.to : linkDestination.href
  }

  function isLinkDestinationCurrent(linkDestination: LinkDestination) {
    if (linkDestination.to === undefined || !appRouter) return false

    const destinationPath = appRouter.resolve(linkDestination.to).path
    const currentPath = appRouter.currentRoute.value.path

    return currentPath === destinationPath || (destinationPath !== '/' && currentPath.startsWith(`${destinationPath}/`))
  }

  function followLinkWithRouter(clickEvent: MouseEvent, linkDestination: LinkDestination) {
    if (linkDestination.to === undefined || !appRouter) return
    if (clickEvent.defaultPrevented || isOpenedElsewhere(clickEvent)) return

    clickEvent.preventDefault()
    appRouter.push(linkDestination.to)
  }

  return { resolveLinkHref, isLinkDestinationCurrent, followLinkWithRouter }
}
