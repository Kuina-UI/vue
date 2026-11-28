import type { FloatingAnchor, FloatingPoint } from '../types/floating-position'

export function isFloatingPoint(requestedAnchor: FloatingAnchor | FloatingPoint): requestedAnchor is FloatingPoint {
  return !('getBoundingClientRect' in requestedAnchor)
}

/** Turn an element, a virtual anchor or a point of the viewport into an anchor to place a floating element against. */
export function resolveFloatingAnchor(requestedAnchor: FloatingAnchor | FloatingPoint): FloatingAnchor {
  if (!isFloatingPoint(requestedAnchor)) return requestedAnchor

  const { x, y } = requestedAnchor

  return { getBoundingClientRect: () => ({ x, y, width: 0, height: 0 }) }
}
