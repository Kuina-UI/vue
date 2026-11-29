export type RouteTarget = string | Record<string, unknown>

export interface LinkDestination {
  href?: string
  to?: RouteTarget
}
