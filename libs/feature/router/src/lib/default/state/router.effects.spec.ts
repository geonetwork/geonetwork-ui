import { Location } from '@angular/common'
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
import { ROUTER_NAVIGATED } from '@ngrx/router-store'
import { provideMockActions } from '@ngrx/effects/testing'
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

const routerConfigMock = {
  searchStateId: 'main',
}

class RouterFacadeMock {
  currentRoute$ = new BehaviorSubject<ActivatedRouteSnapshot>(null)
  routeMap = { dataset: 'dataset', service: 'service', reuse: 'reuse' }
  searchParams$ = new Subject<Params>()
  recordUuid$: Observable<string | null> = new Subject<string | null>()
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
    navigateByUrl: jest.fn(),
    currentNavigation: jest.fn(),
    lastSuccessfulNavigation: jest.fn(),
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
          useValue: routerConfigMock,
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
    it('keeps the title given by the list the record was opened from', () => {
      RouterMock.currentNavigation.mockReturnValue({
        extras: { info: { recordTitle: 'My record' } },
      })
      routerFacade.recordUuid$ = hot('b', { b: 'abcdef' })
      effects = TestBed.inject(fromEffects.RouterEffects)
      const expected = hot('(ab)', {
        a: MdViewActions.setIncompleteMetadata({
          incomplete: { uniqueIdentifier: 'abcdef', title: 'My record' },
        }),
        b: MdViewActions.loadFullMetadata({ uuid: 'abcdef' }),
      })
      expect(effects.navigateToMetadata$).toBeObservable(expected)
    })

    it('loads the record of the route', () => {
      routerFacade.recordUuid$ = hot('a-b', { a: null, b: 'abcdef' })
      effects = TestBed.inject(fromEffects.RouterEffects)
      const expected = hot('--(ab)', {
        a: MdViewActions.setIncompleteMetadata({
          incomplete: {
            uniqueIdentifier: 'abcdef',
            title: '',
          },
        }),
        b: MdViewActions.loadFullMetadata({ uuid: 'abcdef' }),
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

  describe('leaveMetadata$', () => {
    const navigated = { type: ROUTER_NAVIGATED }

    it('closes the record once another page is shown', () => {
      routerFacade.recordUuid$ = hot('a--b----', { a: 'abcdef', b: null })
      actions = hot('-n---n-n', { n: navigated })
      effects = TestBed.inject(fromEffects.RouterEffects)
      const expected = hot('-----a--', { a: MdViewActions.closeMetadata() })
      expect(effects.leaveMetadata$).toBeObservable(expected)
    })

    it('does not close anything on the first page', () => {
      routerFacade.recordUuid$ = hot('a--', { a: null })
      actions = hot('-n-', { n: navigated })
      effects = TestBed.inject(fromEffects.RouterEffects)
      expect(effects.leaveMetadata$).toBeObservable(hot('---'))
    })

    it('does not close the record opened before the other page is shown', () => {
      routerFacade.recordUuid$ = hot('a-b-c--', {
        a: 'abcdef',
        b: null,
        c: 'ghijkl',
      })
      actions = hot('-----n-', { n: navigated })
      effects = TestBed.inject(fromEffects.RouterEffects)
      expect(effects.leaveMetadata$).toBeObservable(hot('-------'))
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
    it.each([
      ['goes back', {}, '/search'],
      ['goes back when there is no fallback', null, undefined],
    ])('%s', (_, previousNavigation, fallbackPath) => {
      RouterMock.lastSuccessfulNavigation.mockReturnValue({
        previousNavigation,
      })
      actions = of(fromActions.backAction({ fallbackPath }))
      effects.navigateBack$.subscribe()
      expect(location.back).toHaveBeenCalledTimes(1)
      expect(router.navigateByUrl).not.toHaveBeenCalled()
    })
    it.each([[null], [{ previousNavigation: null }]])(
      'goes to the fallback from the first page (%j)',
      (lastNavigation) => {
        RouterMock.lastSuccessfulNavigation.mockReturnValue(lastNavigation)
        actions = of(fromActions.backAction({ fallbackPath: '/search' }))
        effects.navigateBack$.subscribe()
        expect(router.navigateByUrl).toHaveBeenCalledWith('/search')
        expect(location.back).not.toHaveBeenCalled()
      }
    )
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
    describe('when the filters change but not the page number', () => {
      beforeEach(() => {
        routerFacade.searchParams$ = hot('-a----b', {
          a: initialParams,
          b: { ...initialParams, q: 'other' },
        })
        effects = TestBed.inject(fromEffects.RouterEffects)
      })
      it('dispatches the Paginate action again, as the filters reset the page', () => {
        const expected = hot('-(abc)(de)', {
          a: new SetFilters({ any: 'any' }, 'main'),
          b: new SetSortBy(['desc', 'createDate'], 'main'),
          c: new Paginate(2, 'main'),
          d: new SetFilters({ any: 'other' }, 'main'),
          e: new Paginate(2, 'main'),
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
