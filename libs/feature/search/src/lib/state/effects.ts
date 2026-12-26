import { Injectable, inject } from '@angular/core'
import { Actions, createEffect, ofType } from '@ngrx/effects'
import { select, Store } from '@ngrx/store'
import {
  buffer,
  combineLatestWith,
  debounceTime,
  from,
  Observable,
  of,
} from 'rxjs'
import {
  catchError,
  map,
  shareReplay,
  switchMap,
  take,
  withLatestFrom,
} from 'rxjs/operators'
import {
  AddResults,
  ClearError,
  ClearResults,
  PAGINATE,
  PatchResultsAggregations,
  REQUEST_MORE_ON_AGGREGATION,
  REQUEST_MORE_RESULTS,
  REQUEST_NEW_RESULTS,
  RequestMoreOnAggregation,
  RequestNewResults,
  SearchActions,
  SET_FAVORITES_ONLY,
  SET_FILTERS,
  SET_INCLUDE_ON_AGGREGATION,
  SET_PAGE_SIZE,
  SET_SEARCH,
  SET_SORT_BY,
  SET_SPATIAL_FILTER_ENABLED,
  SetError,
  SetIncludeOnAggregation,
  SetResultsAggregations,
  SetResultsHits,
  UPDATE_FILTERS,
} from './actions'
import { SearchState, SearchStateSearch } from './reducer'
import { getSearchStateSearch } from './selectors'
import { HttpErrorResponse } from '@angular/common/http'
import { switchMapWithSearchId } from '../utils/operators/search.operator'
import { Geometry } from 'geojson'
import { FILTER_GEOMETRY } from '../filter-geometry.token'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'
import { FavoritesService } from '@geonetwork-ui/api/repository'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { valid as validGeoJson } from 'geojson-validation'

function isValidGeometry(geometry: Geometry | undefined): boolean {
  if (!geometry) return true
  try {
    const errors = validGeoJson(geometry, true) as string[]
    if (errors?.length > 0) throw new Error(errors.join('\n'))
    return true
  } catch (error) {
    console.warn('Error while parsing the geometry filter\n', error)
    return false
  }
}

@Injectable()
export class SearchEffects {
  private actions$ = inject(Actions)
  private store$ = inject<Store<SearchState>>(Store)
  private recordsRepository = inject(RecordsRepositoryInterface)
  private favoritesService = inject(FavoritesService)
  private platformService = inject(PlatformServiceInterface)
  private filterGeometry = inject<Promise<Geometry>>(FILTER_GEOMETRY, {
    optional: true,
  })

  filterGeometry$ = this.filterGeometry
    ? from(this.filterGeometry).pipe(shareReplay())
    : undefined

  private actionsWithNewResults$ = this.actions$.pipe(
    ofType(
      SET_SORT_BY,
      SET_FILTERS,
      UPDATE_FILTERS,
      SET_SEARCH,
      SET_FAVORITES_ONLY,
      SET_SPATIAL_FILTER_ENABLED,
      PAGINATE,
      SET_PAGE_SIZE
    )
  )

  requestNewResults$ = createEffect(() =>
    this.actionsWithNewResults$.pipe(
      // this will aggregate actions until the debounceTime ticks
      buffer(this.actionsWithNewResults$.pipe(debounceTime(0))),
      switchMap((actions: SearchActions[]) => {
        // once we have a list of actions emitted since last time, we can split them by search id
        const requestNewResults = actions
          .map((action) => action.id)
          .filter((value, index, array) => array.indexOf(value) === index)
          .map((searchId) => new RequestNewResults(searchId))
        return of(...requestNewResults)
      })
    )
  )

  loadResults$ = createEffect(() =>
    this.actions$.pipe(
      ofType(REQUEST_MORE_RESULTS, REQUEST_NEW_RESULTS),
      switchMapWithSearchId((action: SearchActions) =>
        this.platformService.getMe().pipe(
          withLatestFrom(
            this.store$.pipe(select(getSearchStateSearch, action.id))
          ),
          switchMap(([, state]) =>
            this.favoritesService.myFavoritesUuid$.pipe(
              take(1),
              switchMap((favorites) => this.search(state, favorites))
            )
          ),
          switchMap(([results, aggregations]) => [
            ...(action.type === REQUEST_NEW_RESULTS
              ? [new ClearResults(action.id)]
              : []),
            new ClearError(action.id),
            new AddResults(results.records, action.id),
            new SetResultsAggregations(aggregations, action.id),
            new SetResultsHits(results.count, action.id),
          ]),
          catchError((error: HttpErrorResponse | Error) => {
            const status = 'status' in error ? error.status : 0
            return of(new SetError(status, error.message, action.id))
          })
        )
      )
    )
  )

  private search(state: SearchStateSearch, favorites: string[]) {
    const { currentPage, pageSize, sort, favoritesOnly } = state.params
    return this.getFilterGeometry(state).pipe(
      switchMap((filterGeometry) =>
        this.recordsRepository
          .search({
            filters: { ...state.config.filters, ...state.params.filters },
            offset: currentPage * pageSize,
            limit: pageSize,
            sort,
            fields: state.config.source,
            filterIds: favoritesOnly && favorites ? favorites : undefined,
            filterGeometry: filterGeometry ?? undefined,
          })
          .pipe(
            combineLatestWith(
              this.recordsRepository.aggregate(state.config.aggregations)
            )
          )
      )
    )
  }

  /** the search goes on without the geometry if it cannot be read */
  private getFilterGeometry(
    state: SearchStateSearch
  ): Observable<Geometry | undefined> {
    if (!state.params.useSpatialFilter || !this.filterGeometry$) {
      return of(undefined)
    }
    return this.filterGeometry$.pipe(
      map((geometry) => (isValidGeometry(geometry) ? geometry : undefined)),
      catchError(() => of(undefined))
    )
  }

  updateRequestAggregation$ = createEffect(() => {
    return this.actions$.pipe(
      ofType<SetIncludeOnAggregation | RequestMoreOnAggregation>(
        SET_INCLUDE_ON_AGGREGATION,
        REQUEST_MORE_ON_AGGREGATION
      ),
      switchMap((action) =>
        this.platformService.getMe().pipe(
          withLatestFrom(
            this.store$.pipe(select(getSearchStateSearch, action.id))
          ),
          switchMap(([, state]) =>
            this.recordsRepository.aggregate({
              [action.aggregationName]:
                state.config.aggregations[action.aggregationName],
            })
          ),
          map((aggregations) => {
            return new PatchResultsAggregations(
              action.aggregationName,
              aggregations[action.aggregationName],
              action.id
            )
          })
        )
      ) // wait for auth to be known
    )
  })
}
