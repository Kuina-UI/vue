declare const process: { env: Record<string, string | undefined> }

const warnedMessages = new Set<string>()

export function isDevelopmentBuild() {
  try {
    return process.env.NODE_ENV !== 'production'
  } catch {
    return false
  }
}

/** Warn the developer once about a misuse, and stay silent in production builds. */
export function warnInDevelopment(warningMessage: string) {
  if (!isDevelopmentBuild() || warnedMessages.has(warningMessage)) return

  warnedMessages.add(warningMessage)
  console.warn(`[Kuina UI] ${warningMessage}`)
}
