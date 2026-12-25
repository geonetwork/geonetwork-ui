import { TestBed } from '@angular/core/testing'
import { Route, Router } from '@angular/router'
import { HomePageComponent } from '../home/home-page/home-page.component'
import { NewsPageComponent } from '../home/news-page/news-page.component'
import { OrganisationsPageComponent } from '../home/organisations-page/organisations-page.component'
import { SearchPageComponent } from '../home/search/search-page/search-page.component'
import { RecordPageComponent } from '../record/record-page/record-page.component'

import { DatahubRouterService } from './datahub-router.service'
import { ROUTER_ROUTE_ORGANIZATION } from '@geonetwork-ui/feature/router'
import { OrganizationPageComponent } from '../organization/organization-page/organization-page.component'

const RouterMock = {
  resetConfig: jest.fn(),
}

const expectedRoutes = [
  {
    path: 'home',
    redirectTo: '',
    pathMatch: 'prefix',
    title: 'datahub.pageTitle.home',
  },
  {
    path: '',
    title: 'datahub.pageTitle.home',
    loadComponent: expect.any(Function),
    data: {
      shouldDetach: true,
    },
    children: [
      {
        path: '',
        redirectTo: 'news',
        pathMatch: 'prefix',
      },
      {
        path: 'news',
        loadComponent: expect.any(Function),
        data: {
          shouldDetach: true,
        },
        title: 'datahub.pageTitle.home',
      },
      {
        path: 'search',
        loadComponent: expect.any(Function),
        data: {
          shouldDetach: true,
        },
        title: 'datahub.pageTitle.recordSearch',
      },
      {
        path: 'organisations',
        loadComponent: expect.any(Function),
        data: {
          shouldDetach: true,
        },
        title: 'datahub.pageTitle.organizations',
      },
    ],
  },
  {
    path: `dataset/:metadataUuid`,
    loadComponent: expect.any(Function),
    title: 'entityTitle',
  },
  {
    path: `service/:metadataUuid`,
    loadComponent: expect.any(Function),
    title: 'entityTitle',
  },
  {
    path: `reuse/:metadataUuid`,
    loadComponent: expect.any(Function),
    title: 'entityTitle',
  },
  {
    path: `${ROUTER_ROUTE_ORGANIZATION}/:name`,
    loadComponent: expect.any(Function),
    data: {
      shouldDetach: true,
    },
    title: 'entityTitle',
  },
  { path: '**', redirectTo: '', pathMatch: 'full' },
]
describe('DatahubRouterService', () => {
  let service: DatahubRouterService

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Router,
          useValue: RouterMock,
        },
      ],
    })
    service = TestBed.inject(DatahubRouterService)
  })

  it('should be created', () => {
    expect(service).toBeTruthy()
  })
  it('build routes', () => {
    expect(service.buildRoutes()).toEqual(expectedRoutes)
  })
  it('reset config', () => {
    service.initRoutes()
    expect(RouterMock.resetConfig).toHaveBeenCalledWith(expectedRoutes)
  })
  it('loads each page on demand', async () => {
    const routes = service.buildRoutes()
    const load = (route: Route) => (route.loadComponent as () => unknown)()
    const [, home, dataset, service_, reuse, organization] = routes
    const [, news, search, organisations] = home.children
    await expect(load(home)).resolves.toBe(HomePageComponent)
    await expect(load(news)).resolves.toBe(NewsPageComponent)
    await expect(load(search)).resolves.toBe(SearchPageComponent)
    await expect(load(organisations)).resolves.toBe(OrganisationsPageComponent)
    await expect(load(dataset)).resolves.toBe(RecordPageComponent)
    await expect(load(service_)).resolves.toBe(RecordPageComponent)
    await expect(load(reuse)).resolves.toBe(RecordPageComponent)
    await expect(load(organization)).resolves.toBe(OrganizationPageComponent)
  })
})
