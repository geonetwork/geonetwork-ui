import { ComponentFixture, TestBed } from '@angular/core/testing'
import {
  ROUTER_ROUTE_SEARCH,
  RouterFacade,
} from '@geonetwork-ui/feature/router'
import { BehaviorSubject, firstValueFrom } from 'rxjs'
import {
  ROUTER_ROUTE_NEWS,
  ROUTER_ROUTE_ORGANIZATIONS,
} from '../../router/constants'

import { NavigationMenuComponent } from './navigation-menu.component'
import { MockBuilder } from 'ng-mocks'

jest.mock('@geonetwork-ui/util/app-config', () => ({
  getThemeConfig: () => ({
    HEADER_FOREGROUND_COLOR: 'white',
  }),
  getOptionalSearchConfig() {
    return {
      LIMIT: 10,
    }
  },
}))

const routerFacadeMock = {
  currentRoute$: new BehaviorSubject({
    url: [{ path: ROUTER_ROUTE_NEWS }],
  }),
}

describe('NavigationMenuComponent', () => {
  let component: NavigationMenuComponent
  let fixture: ComponentFixture<NavigationMenuComponent>

  beforeEach(() => MockBuilder(NavigationMenuComponent))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        {
          provide: RouterFacade,
          useValue: routerFacadeMock,
        },
      ],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(NavigationMenuComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('accessibility', () => {
    beforeEach(() => {
      component.isMobile$ = new BehaviorSubject(false)
      routerFacadeMock.currentRoute$.next({
        url: [{ path: ROUTER_ROUTE_SEARCH }],
      })
      fixture.detectChanges()
    })
    afterEach(() => {
      routerFacadeMock.currentRoute$.next({
        url: [{ path: ROUTER_ROUTE_NEWS }],
      })
    })
    it('is a navigation landmark', () => {
      expect(fixture.nativeElement.getAttribute('role')).toBe('navigation')
    })
    it('makes the tabs links, as they change page', () => {
      const tabs: HTMLElement[] = Array.from(
        fixture.nativeElement.querySelectorAll('[data-cy="navigationTab"]')
      )
      expect(tabs.map((tab) => tab.tagName)).toEqual(['A', 'A', 'A'])
    })
    it('marks the tab of the current page', () => {
      const tabs: HTMLElement[] = Array.from(
        fixture.nativeElement.querySelectorAll('[data-cy="navigationTab"]')
      )
      expect(tabs.map((tab) => tab.getAttribute('aria-current'))).toEqual([
        null,
        'page',
        null,
      ])
    })
  })

  describe('should display activeLink$', () => {
    it('displays initially activeLabel for news', async () => {
      const activeLabel = (await firstValueFrom(component.activeLink$)).label
      expect(activeLabel).toEqual('datahub.header.news')
    })
    describe('navigate to search route', () => {
      beforeEach(() => {
        routerFacadeMock.currentRoute$.next({
          url: [{ path: ROUTER_ROUTE_SEARCH }],
        })
      })
      it('displays activeLabel for search', async () => {
        const activeLabel = (await firstValueFrom(component.activeLink$)).label
        expect(activeLabel).toEqual('datahub.header.datasets')
      })
    })
    describe('navigate to organisations route', () => {
      beforeEach(() => {
        routerFacadeMock.currentRoute$.next({
          url: [{ path: ROUTER_ROUTE_ORGANIZATIONS }],
        })
      })
      it('displays activeLabel for organisations', async () => {
        const activeLabel = (await firstValueFrom(component.activeLink$)).label
        expect(activeLabel).toEqual('datahub.header.organizations')
      })
    })
    describe('navigate to a route with missing label', () => {
      beforeEach(() => {
        routerFacadeMock.currentRoute$.next({
          url: [{ path: 'ROUTE_WITHOUT_LABEL' }],
        })
      })
      it('displays empty string as activeLabel', async () => {
        const activeLabel = (await firstValueFrom(component.activeLink$)).label
        expect(activeLabel).toEqual('')
      })
    })
  })
})
