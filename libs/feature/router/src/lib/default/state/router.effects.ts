import { Location } from '@angular/common'
import { inject, Injectable, Type } from '@angular/core'
import { ActivatedRouteSnapshot, Router } from '@angular/router'
import { MdViewActions } from '@geonetwork-ui/feature/record'
import {
  FieldsService,
  Paginate,
  SearchActions,
  SetFilters,
  SetSortBy,
} from '@geonetwork-ui/feature/search'
import {
  FieldFilters,
  SortByEnum,
} from '@geonetwork-ui/common/domain/model/search'
import { Actions, createEffect, ofType } from '@ngrx/effects'
import { ROUTER_NAVIGATION, RouterNavigationAction } from '@ngrx/router-store'
import { Action } from '@ngrx/store'
import { Observable, of, pairwise, startWith } from 'rxjs'
import {
  filter,
  map,
  mergeMap,
  switchMap,
  take,
  tap,
  withLatestFrom,
} from 'rxjs/operators'
import * as RouterActions from './router.actions'
import { RouterFacade } from './router.facade'
import {
  ROUTE_PARAMS,
  ROUTER_ROUTE_DATASET,
  ROUTER_ROUTE_REUSE,
  ROUTER_ROUTE_SEARCH,
  ROUTER_ROUTE_SERVICE,
} from '../constants'
import { sortByFromString, sortByToString } from '@geonetwork-ui/util/shared'
import { ROUTER_CONFIG, RouterConfigModel } from '../router.config'
import { RouterService } from '../router.service'

const RECORD_ROUTE_PATHS = [
  ROUTER_ROUTE_DATASET,
  ROUTER_ROUTE_SERVICE,
  ROUTER_ROUTE_REUSE,
].map((route) => `${route}/:metadataUuid`)

/**
 * Finds the route showing the given component or, without a component, the route
 * with one of the given paths: a page loaded on demand has no component in its
 * route configuration
 */
function findRoute(
  route: ActivatedRouteSnapshot,
  component: Type<unknown> | undefined,
  paths: string[]
): ActivatedRouteSnapshot | null {
  const config = route.routeConfig
  const matches =
    component !== undefined
      ? config?.component === component
      : paths.includes(config?.path)
  if (config && matches) return route
  for (const child of route.children ?? []) {
    const found = findRoute(child, component, paths)
    if (found) return found
  }
  return null
}

/**
 * Emits the route of each navigation to the given component or paths
 */
function navigationTo(component: Type<unknown> | undefined, paths: string[]) {
  return (actions$: Observable<Action>) =>
    actions$.pipe(
      ofType<RouterNavigationAction>(ROUTER_NAVIGATION),
      map((action) =>
        findRoute(action.payload.routerState.root, component, paths)
      ),
      filter((route) => !!route)
    )
}

@Injectable()
export class RouterEffects {
  private _actions$ = inject(Actions)
  private _router = inject(Router)
  private _location = inject(Location)
  private facade = inject(RouterFacade)
  private routerConfig = inject<RouterConfigModel>(ROUTER_CONFIG)
  private fieldsService = inject(FieldsService)
  private routerService = inject(RouterService)

  navigate$ = createEffect(
    () =>
      this._actions$.pipe(
        ofType(RouterActions.goAction),
        tap(({ path, query: queryParams, queryParamsHandling }) => {
          this._router.navigate([path], {
            queryParams,
            queryParamsHandling,
          })
        })
      ),
    { dispatch: false }
  )

  syncSearchState$ = createEffect(() =>
    this.facade.searchParams$.pipe(
      // the filters can take time to be built: only the latest params matter
      switchMap((searchParams: Record<string, string>) =>
        this.fieldsService
          .buildFiltersFromFieldValues(searchParams)
          .pipe(map((filters) => [searchParams, filters] as const))
      ),
      startWith([null, {}] as [Record<string, string>, FieldFilters]),
      pairwise(),
      map(([[oldParams, oldFilters], [newParams, newFilters]]) => {
        let sortBy =
          ROUTE_PARAMS.SORT in newParams
            ? sortByFromString(newParams[ROUTE_PARAMS.SORT])
            : this.routerService.getDefaultSort()
        let pageNumber =
          ROUTE_PARAMS.PAGE in newParams
            ? parseInt(newParams[ROUTE_PARAMS.PAGE])
            : 1
        if (oldParams !== null) {
          const oldSort =
            ROUTE_PARAMS.SORT in oldParams
              ? sortByFromString(oldParams[ROUTE_PARAMS.SORT])
              : this.routerService.getDefaultSort()
          if (JSON.stringify(sortBy) === JSON.stringify(oldSort)) {
            sortBy = null
          }
          const oldPage =
            ROUTE_PARAMS.PAGE in oldParams
              ? parseInt(oldParams[ROUTE_PARAMS.PAGE])
              : 1
          if (pageNumber === oldPage) {
            pageNumber = null
          }
        }
        const filters =
          JSON.stringify(oldFilters) === JSON.stringify(newFilters)
            ? null
            : newFilters
        return [sortBy, pageNumber, filters] as const
      }),
      mergeMap(([sortBy, pageNumber, filters]) => {
        const actions: SearchActions[] = []
        if (filters !== null) {
          actions.push(new SetFilters(filters, this.routerConfig.searchStateId))
        }
        if (sortBy !== null) {
          actions.push(new SetSortBy(sortBy, this.routerConfig.searchStateId))
        }
        if (pageNumber !== null) {
          actions.push(
            new Paginate(pageNumber, this.routerConfig.searchStateId)
          )
        }
        return of(...actions)
      })
    )
  )

  /**
   * This effect is needed because on the page load, the search params from the URL are
   * directly applied to the underlying search facade; this means that it doesn't go
   * through the RouterSearchService which makes sure that a relevancy sort is applied
   * whenever there's a full text search criteria set.
   */
  applyInitialRelevancySort$ = createEffect(
    () =>
      this.facade.searchParams$.pipe(
        take(1),
        tap((filters) => {
          const relevancySort = sortByToString(SortByEnum.RELEVANCY)
          if (
            filters['q'] &&
            (!Array.isArray(filters['q']) || filters['q'].length > 0) &&
            !filters[ROUTE_PARAMS.SORT]
          ) {
            this.facade.updateSearch({
              ...filters,
              [ROUTE_PARAMS.SORT]: relevancySort,
            })
          }
        })
      ),
    { dispatch: false }
  )

  /**
   * This effect will load the metadata when a navigation to
   * a metadata record happens
   */
  navigateToMetadata$ = createEffect(() =>
    this._actions$.pipe(
      navigationTo(this.routerConfig.recordRouteComponent, RECORD_ROUTE_PATHS),
      switchMap((activatedRouteSnapshot) =>
        of(
          MdViewActions.setIncompleteMetadata({
            incomplete: {
              uniqueIdentifier: activatedRouteSnapshot.params.metadataUuid,
              title: '',
            },
          }),
          MdViewActions.loadFullMetadata({
            uuid: activatedRouteSnapshot.params.metadataUuid,
          })
        )
      )
    )
  )

  /**
   * This effect will correct the record kind in the URL when
   * the loaded metadata does not match the current route
   */
  correctRecordUrl$ = createEffect(
    () =>
      this._actions$.pipe(
        ofType(MdViewActions.loadFullMetadataSuccess),
        withLatestFrom(this.facade.currentRoute$),
        filter(
          ([{ full }, route]) =>
            !!full.kind &&
            full.uniqueIdentifier === route?.params.metadataUuid &&
            route.url[0]?.path !== this.facade.routeMap[full.kind]
        ),
        tap(([{ full }]) => {
          this._router.navigate(
            ['/', this.facade.routeMap[full.kind], full.uniqueIdentifier],
            {
              queryParamsHandling: 'preserve',
              preserveFragment: true,
              replaceUrl: true,
            }
          )
        })
      ),
    { dispatch: false }
  )

  /**
   * This effect will close the metadata when a navigation to
   * the search results happens
   */
  navigateToSearch$ = createEffect(() =>
    this._actions$.pipe(
      navigationTo(this.routerConfig.searchRouteComponent, [
        ROUTER_ROUTE_SEARCH,
      ]),
      map(() => MdViewActions.closeMetadata())
    )
  )

  navigateBack$ = createEffect(
    () =>
      this._actions$.pipe(
        ofType(RouterActions.backAction),
        tap(() => this._location.back())
      ),
    { dispatch: false }
  )

  navigateForward$ = createEffect(
    () =>
      this._actions$.pipe(
        ofType(RouterActions.forwardAction),
        tap(() => this._location.forward())
      ),
    { dispatch: false }
  )
}
