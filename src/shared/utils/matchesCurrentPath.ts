function readPath(pageUrl: string) {
  const pathWithoutQuery = /^https?:\/\//.test(pageUrl) ? new URL(pageUrl).pathname : pageUrl.split(/[?#]/)[0]!

  return pathWithoutQuery.replace(/\/+$/, '')
}

/** Tell whether a link leads to the current page or to one of its parent pages. */
export function matchesCurrentPath(destinationUrl: string, currentUrl: string) {
  if (!destinationUrl.startsWith('/')) return false

  const destinationPath = readPath(destinationUrl)
  const currentPath = readPath(currentUrl)

  return currentPath === destinationPath || (destinationPath !== '' && currentPath.startsWith(`${destinationPath}/`))
}
