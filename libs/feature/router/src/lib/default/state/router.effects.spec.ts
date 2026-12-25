import { Location } from '@angular/common'
import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  ActivatedRouteSnapshot,
  Params,
  Router,
  UrlSegment,
} from '@angular/router'
import { MdViewActions } from '@geonetwork-ui/feature/record'
import {
  FieldsService,
  Paginate,
  SetFilters,
  SetSortBy,
} from '@geonetwork-ui/feature/search'
import { provideMockActions } from '@ngrx/effects/testing'
import { routerNavigationAction } from '@ngrx/router-store'
import { Action } from '@ngrx/store'
import { cold, hot } from 'jasmine-marbles'
import { BehaviorSubject, Observable, of, Subject, Subscription } from 'rxjs'
import * as fromActions from './router.actions'
import { RouterGoActionPayload } from './router.actions'
import * as fromEffects from './router.effects'
import { RouterFacade } from './router.facade'
import { ROUTER_CONFIG } from '../router.config'
import { ROUTE_PARAMS } from '../constants'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { RouterService } from '../router.service'
import { MockProvider } from 'ng-mocks'
import { simpleServiceRecordFixture } from '@geonetwork-ui/common/fixtures'

class SearchRouteComponent extends Component {}
class MetadataRouteComponent extends Component {}
class ServiceRouteComponent extends Component {}
class ReuseRouteComponent extends Component {}

const routerConfigMock = {
  searchStateId: 'main',
  searchRouteComponent: SearchRouteComponent,
  recordRouteComponent: MetadataRouteComponent,
  serviceRouteComponent: ServiceRouteComponent,
  reuseRouteComponent: ReuseRouteComponent,
}

class RouterFacadeMock {
  currentRoute$ = new BehaviorSubject<ActivatedRouteSnapshot>(null)
  routeMap = { dataset: 'dataset', service: 'service', reuse: 'reuse' }
  searchParams$ = new Subject<Params>()
  updateSearch = jest.fn()
}

const initialParams: Params = {
  q: 'any',
  [ROUTE_PARAMS.SORT]: '-createDate',
  [ROUTE_PARAMS.PAGE]: '2',
}

class FieldsServiceMock {
  mapping = {
    organization: 'OrgForResource',
    q: 'any',
  }
  buildFiltersFromFieldValues = jest.fn((fieldValues) =>
    of(
      Object.keys(fieldValues).reduce((prev, curr) => {
        const filterName = this.mapping[curr]
        if (!filterName) return prev
        const values = fieldValues[curr]
        return {
          ...prev,
          [filterName]: values,
        }
      }, {})
    )
  )
}

describe('RouterEffects', () => {
  let router: Router
  let routerFacade: RouterFacade
  let location: Location
  let effects: fromEffects.RouterEffects
  let actions: Observable<Action>

  const RouterMock = {
    navigate: jest.fn(),
  }
  const LocationMock = {
    back: jest.fn(),
    forward: jest.fn(),
  }

  beforeEach(() => jest.resetAllMocks())

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        fromEffects.RouterEffects,
        provideMockActions(() => actions),
        {
          provide: Router,
          useValue: RouterMock,
        },
        {
          provide: Location,
          useValue: LocationMock,
        },
        {
          provide: ROUTER_CONFIG,
          useFactory: () => ({ ...routerConfigMock }),
        },
        {
          provide: RouterFacade,
          useClass: RouterFacadeMock,
        },
        {
          provide: FieldsService,
          useClass: FieldsServiceMock,
        },
        MockProvider(RouterService, {
          getDefaultSort: () => ['desc', 'resourceDate.date'],
        }),
      ],
    })

    router = TestBed.inject(Router)
    routerFacade = TestBed.inject(RouterFacade) as any
    location = TestBed.inject(Location)
  })

  describe('navigateToMetadata$', () => {
    beforeEach(() => {
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('should dispatch a loadFullMetadata action', () => {
      actions = hot('-a', {
        a: routerNavigationAction({
          payload: {
            routerState: {
              root: {
                routeConfig: {
                  component: MetadataRouteComponent,
                },
                params: {
                  metadataUuid: 'abcdef',
                },
              },
            },
          },
        } as any),
      })
      const expected = hot('-(ba)', {
        a: MdViewActions.loadFullMetadata({ uuid: 'abcdef' }),
        b: MdViewActions.setIncompleteMetadata({
          incomplete: {
            uniqueIdentifier: 'abcdef',
            title: '',
          },
        }),
      })
      expect(effects.navigateToMetadata$).toBeObservable(expected)
    })
  })

  describe('correctRecordUrl$', () => {
    let actions$: Subject<Action>
    let currentRoute$: BehaviorSubject<ActivatedRouteSnapshot>
    let subscription: Subscription
    let record: ReturnType<typeof simpleServiceRecordFixture>

    beforeEach(() => {
      record = simpleServiceRecordFixture()
      actions$ = new Subject<Action>()
      actions = actions$
      currentRoute$ = (routerFacade as unknown as RouterFacadeMock)
        .currentRoute$
      currentRoute$.next({
        params: { metadataUuid: record.uniqueIdentifier },
        url: [new UrlSegment('dataset', {})],
      } as ActivatedRouteSnapshot)
      effects = TestBed.inject(fromEffects.RouterEffects)
      subscription = effects.correctRecordUrl$.subscribe()
    })

    afterEach(() => subscription.unsubscribe())

    it('corrects the record kind and preserves query, fragment and history', () => {
      actions$.next(MdViewActions.loadFullMetadataSuccess({ full: record }))

      expect(router.navigate).toHaveBeenCalledTimes(1)
      expect(router.navigate).toHaveBeenCalledWith(
        ['/', 'service', record.uniqueIdentifier],
        {
          queryParamsHandling: 'preserve',
          preserveFragment: true,
          replaceUrl: true,
        }
      )
    })

    it('does not navigate when the record kind already matches', () => {
      currentRoute$.next({
        ...currentRoute$.value,
        url: [new UrlSegment('service', {})],
      } as ActivatedRouteSnapshot)

      actions$.next(MdViewActions.loadFullMetadataSuccess({ full: record }))

      expect(router.navigate).not.toHaveBeenCalled()
    })

    it('ignores metadata loaded for a previous record', () => {
      currentRoute$.next({
        ...currentRoute$.value,
        params: { metadataUuid: 'another-record' },
      } as ActivatedRouteSnapshot)

      actions$.next(MdViewActions.loadFullMetadataSuccess({ full: record }))

      expect(router.navigate).not.toHaveBeenCalled()
    })

    it('does not navigate outside a record page', () => {
      currentRoute$.next({ params: {}, url: [] } as ActivatedRouteSnapshot)

      actions$.next(MdViewActions.loadFullMetadataSuccess({ full: record }))

      expect(router.navigate).not.toHaveBeenCalled()
    })
  })

  describe('routes without component', () => {
    beforeEach(() => {
      const config = TestBed.inject(ROUTER_CONFIG)
      delete config.searchRouteComponent
      delete config.recordRouteComponent
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('recognizes a record route by its path, also in a child route', () => {
      actions = hot('-a', {
        a: routerNavigationAction({
          payload: {
            routerState: {
              root: {
                routeConfig: null,
                params: {},
                children: [
                  {
                    routeConfig: { path: 'reuse/:metadataUuid' },
                    params: { metadataUuid: 'abcdef' },
                    children: [],
                  },
                ],
              },
            },
          },
        } as any),
      })
      const expected = hot('-(ba)', {
        a: MdViewActions.loadFullMetadata({ uuid: 'abcdef' }),
        b: MdViewActions.setIncompleteMetadata({
          incomplete: { uniqueIdentifier: 'abcdef', title: '' },
        }),
      })
      expect(effects.navigateToMetadata$).toBeObservable(expected)
    })
    it('recognizes the search route by its path', () => {
      actions = hot('-a-b', {
        a: routerNavigationAction({
          payload: {
            routerState: {
              root: { routeConfig: { path: 'search' }, params: {} },
            },
          },
        } as any),
        b: routerNavigationAction({
          payload: {
            routerState: {
              root: { routeConfig: { path: 'organisations' }, params: {} },
            },
          },
        } as any),
      })
      const expected = hot('-a', {
        a: MdViewActions.closeMetadata(),
      })
      expect(effects.navigateToSearch$).toBeObservable(expected)
    })
  })

  describe('navigateToSearch$', () => {
    beforeEach(() => {
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('should dispatch a loadFullMetadata action', () => {
      actions = hot('-a', {
        a: routerNavigationAction({
          payload: {
            routerState: {
              root: {
                routeConfig: {
                  component: SearchRouteComponent,
                },
                params: {},
              },
            },
          },
        } as any),
      })
      const expected = hot('-a', {
        a: MdViewActions.closeMetadata(),
      })
      expect(effects.navigateToSearch$).toBeObservable(expected)
    })
  })

  describe('navigate$', () => {
    beforeEach(() => {
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('should call router navigate', () => {
      const payload: RouterGoActionPayload = {
        path: '.',
        query: {
          id: 10,
        },
      }
      actions = hot('--a', { a: fromActions.goAction(payload) })

      effects.navigate$.subscribe(() => {
        const { path, query: queryParams } = payload
        expect(router.navigate).toHaveBeenCalledWith(path, {
          queryParams,
        })
      })
    })
  })

  describe('navigateBack$', () => {
    beforeEach(() => {
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('should call location back', () => {
      actions = hot('-a', { a: fromActions.backAction() })

      effects.navigate$.subscribe(() => {
        expect(location.back).toHaveBeenCalled()
      })
    })
  })

  describe('navigateForward$', () => {
    beforeEach(() => {
      effects = TestBed.inject(fromEffects.RouterEffects)
    })
    it('should call location forward', () => {
      actions = hot('-a', { a: fromActions.forwardAction() })

      effects.navigate$.subscribe(() => {
        expect(location.forward).toHaveBeenCalled()
      })
    })
  })

  describe('syncSearchState$', () => {
    describe('when a sort value in the route', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a', {
          a: initialParams,
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('dispatches SetFilters, SortBy, Paginate actions on initial params', () => {
        const expected = hot('-(abc)', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
    describe('when no sort or page value in the route', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a----b', {
          a: initialParams,
          b: {
            q: 'any',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('dispatches SetFilters and SortBy and Paginate actions with default sort value', () => {
        const expected = hot('-(abc)(de)', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
          d: new SetSortBy(['desc', 'resourceDate.date'], 'main'),
          e: new Paginate(1, 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
    describe('when a page number is in the route', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a----b', {
          a: initialParams,
          b: {
            q: 'any',
            [ROUTE_PARAMS.PAGE]: '12',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('dispatches Paginate action accordingly', () => {
        const expected = hot('-(abc)(de)', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
          d: new SetSortBy(['desc', 'resourceDate.date'], 'main'),
          e: new Paginate(12, 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
    describe('when only the sort param changes', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a----b----c', {
          a: initialParams,
          b: {
            [ROUTE_PARAMS.PAGE]: '12',
            [ROUTE_PARAMS.SORT]: 'createDate',
          },
          c: {
            [ROUTE_PARAMS.PAGE]: '12',
            [ROUTE_PARAMS.SORT]: '-title',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('only dispatches a SortBy action', () => {
        const expected = hot('-(abc)(def)g', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
          d: new SetFilters({}, 'main'),
          e: new SetSortBy(['asc', 'createDate'], 'main'),
          f: new Paginate(12, 'main'),
          g: new SetSortBy(['desc', 'title'], 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
    describe('when the params change before their filters are built', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a--b', {
          a: { organization: 'orgA' },
          b: initialParams,
        })
        jest
          .spyOn(TestBed.inject(FieldsService), 'buildFiltersFromFieldValues')
          .mockReturnValueOnce(
            cold('-----(f|)', { f: { OrgForResource: { orgA: true } } })
          )
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('only applies the latest params', () => {
        const expected = hot('----(abc)', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
    describe('when identical params are received', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a----a', { a: initialParams })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('dispatches no action', () => {
        const expected = hot('-(abc)-', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
        })
        expect(effects.syncSearchState$).toBeObservable(expected)
      })
    })
  })

  describe('applyInitialRelevancySort$', () => {
    describe('when the initial params contain a full text criteria and no sort', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('a', {
          a: {
            q: 'hello world',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('adds a sort by relevancy in the params', () => {
        effects.applyInitialRelevancySort$.subscribe(() => {
          expect(routerFacade.updateSearch).toHaveBeenCalledWith({
            q: 'hello world',
            [ROUTE_PARAMS.SORT]: '-_score',
          })
        })
      })
    })
    describe('when the initial params contain a full text criteria and a sort criteria', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('a', {
          a: {
            q: 'hello world',
            _sort: 'changeDate',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('does not change the params', () => {
        effects.applyInitialRelevancySort$.subscribe(() => {
          expect(routerFacade.updateSearch).not.toHaveBeenCalled()
        })
      })
    })
    describe('when the initial params do not contain a full text criteria', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('a', {
          a: {
            tag: 'opendata',
          },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('does not change the params', () => {
        effects.applyInitialRelevancySort$.subscribe(() => {
          expect(routerFacade.updateSearch).not.toHaveBeenCalled()
        })
      })
    })
  })
})
