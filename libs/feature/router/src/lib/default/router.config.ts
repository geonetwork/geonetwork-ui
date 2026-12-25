import { InjectionToken, Type } from '@angular/core'

/**
 * The route components are optional: without them, the routes are recognized
 * by their path (see `ROUTER_ROUTE_SEARCH` and the record routes), which lets
 * an application load its pages on demand
 */
export interface RouterConfigModel {
  searchStateId: string
  searchRouteComponent?: Type<any>
  recordRouteComponent?: Type<any>
  serviceRouteComponent?: Type<any>
  reuseRouteComponent?: Type<any>
  organizationRouteComponent?: Type<any>
}

export const ROUTER_CONFIG = new InjectionToken<RouterConfigModel>(
  'router.config'
)
