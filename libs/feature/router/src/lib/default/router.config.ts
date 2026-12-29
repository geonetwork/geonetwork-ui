import { InjectionToken, Type } from '@angular/core'

/**
 * The components are only used by the default routes of `RouterService`
 */
export interface RouterConfigModel {
  searchStateId: string
  searchRouteComponent?: Type<any>
  recordRouteComponent?: Type<any>
  organizationRouteComponent?: Type<any>
}

export const ROUTER_CONFIG = new InjectionToken<RouterConfigModel>(
  'router.config'
)
