import { Injectable, inject } from '@angular/core'
import { RouterService } from '../router.service'
import { RouterReducerState } from '@ngrx/router-store'
import { select, Store } from '@ngrx/store'
import { distinctUntilChanged, filter, map, take } from 'rxjs/operators'
import {
  ROUTER_ROUTE_DATASET,
  ROUTER_ROUTE_SEARCH,
  ROUTER_ROUTE_SERVICE,
  ROUTER_ROUTE_REUSE,
  SearchRouteParams,
} from '../constants'
import {
  backAction,
  forwardAction,
  goAction,
  RouterGoActionPayload,
} from './router.actions'
import { selectCurrentRoute, selectRouteParams } from './router.selectors'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { expandQueryParams, flattenQueryParams } from './query-params.utils'

@Injectable()
export class RouterFacade {
  private store = inject<Store<RouterReducerState>>(Store)
  private routerService = inject(RouterService)

  currentRoute$ = this.store.pipe(select(selectCurrentRoute))
  pathParams$ = this.store.pipe(select(selectRouteParams))

  searchParams$ = this.currentRoute$.pipe(
    filter((route) => !!route),
    filter((route) => route.url[0]?.path.startsWith(ROUTER_ROUTE_SEARCH)),
    map((route) => route.queryParams),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    map(expandQueryParams)
  )

  recordUuid$ = this.currentRoute$.pipe(
    filter((route) => !!route),
    map((route): string | null => route.params.metadataUuid ?? null),
    distinctUntilChanged()
  )

  routeMap = {
    dataset: ROUTER_ROUTE_DATASET,
    service: ROUTER_ROUTE_SERVICE,
    reuse: ROUTER_ROUTE_REUSE,
  }

  goToMetadata(metadata: CatalogRecord) {
    const selectedRoute = this.routeMap[metadata.kind] || ROUTER_ROUTE_DATASET
    this.pathParams$
      .pipe(
        take(1),
        filter((params) => params.metadataUuid !== metadata.uniqueIdentifier)
      )
      .subscribe(() => {
        this.go({
          path: `${selectedRoute}/${metadata.uniqueIdentifier}`,
          info: { recordTitle: metadata.title },
        })
      })
  }

  goToOrganization(organizationName: string) {
    const safeOrgName = organizationName.replace(/\//g, '')
    const path = `${this.routerService.getOrganizationPageRoute()}/${safeOrgName}`
    this.go({
      path,
      queryParamsHandling: '',
    })
  }

  updateSearch(query?: SearchRouteParams) {
    this.go({
      path: this.routerService.getSearchRoute(),
      ...(query && { query: flattenQueryParams(query) }),
      queryParamsHandling: 'merge',
    })
  }

  setSearch(query?: SearchRouteParams) {
    this.go({
      path: this.routerService.getSearchRoute(),
      ...(query && { query: flattenQueryParams(query) }),
    })
  }

  go(payload: RouterGoActionPayload) {
    this.store.dispatch(goAction(payload))
  }

  /**
   * @param fallbackPath where to go when the current page is the first one opened in the application
   */
  back(fallbackPath?: string) {
    this.store.dispatch(backAction({ fallbackPath }))
  }

  forward() {
    this.store.dispatch(forwardAction())
  }
}
