import { inject, Injectable } from '@angular/core'
import { Router, Routes } from '@angular/router'
import {
  ROUTER_ROUTE_DATASET,
  ROUTER_ROUTE_ORGANIZATION,
  ROUTER_ROUTE_REUSE,
  ROUTER_ROUTE_SEARCH,
  ROUTER_ROUTE_SERVICE,
} from '@geonetwork-ui/feature/router'
import {
  ROUTER_ROUTE_HOME,
  ROUTER_ROUTE_NEWS,
  ROUTER_ROUTE_ORGANIZATIONS,
} from './constants'
import {
  SortByEnum,
  SortByField,
} from '@geonetwork-ui/common/domain/model/search'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'

marker('datahub.pageTitle.home')
marker('datahub.pageTitle.recordSearch')
marker('datahub.pageTitle.organizations')

@Injectable({
  providedIn: 'root',
})
export class DatahubRouterService {
  private router = inject(Router)

  initRoutes() {
    this.router.resetConfig(this.buildRoutes())
  }

  // the pages are loaded on demand, so that a page does not download the code
  // of the others; the imports are written in the routes for the server to
  // preload the code of the page it renders
  buildRoutes(): Routes {
    return [
      {
        path: ROUTER_ROUTE_HOME,
        redirectTo: ``,
        pathMatch: 'prefix',
        title: 'datahub.pageTitle.home',
      },
      {
        path: '',
        title: 'datahub.pageTitle.home',
        loadComponent: () =>
          import('../home/home-page/home-page.component').then(
            (m) => m.HomePageComponent
          ),
        data: {
          shouldDetach: true,
        },
        children: [
          {
            path: '',
            redirectTo: ROUTER_ROUTE_NEWS,
            pathMatch: 'prefix',
          },
          {
            path: ROUTER_ROUTE_NEWS,
            loadComponent: () =>
              import('../home/news-page/news-page.component').then(
                (m) => m.NewsPageComponent
              ),
            data: {
              shouldDetach: true,
            },
            title: 'datahub.pageTitle.home',
          },
          {
            path: ROUTER_ROUTE_SEARCH,
            loadComponent: () =>
              import('../home/search/search-page/search-page.component').then(
                (m) => m.SearchPageComponent
              ),
            data: {
              shouldDetach: true,
            },
            title: 'datahub.pageTitle.recordSearch',
          },
          {
            path: ROUTER_ROUTE_ORGANIZATIONS,
            loadComponent: () =>
              import('../home/organisations-page/organisations-page.component').then(
                (m) => m.OrganisationsPageComponent
              ),
            data: {
              shouldDetach: true,
            },
            title: 'datahub.pageTitle.organizations',
          },
        ],
      },
      {
        path: `${ROUTER_ROUTE_DATASET}/:metadataUuid`,
        loadComponent: () =>
          import('../record/record-page/record-page.component').then(
            (m) => m.RecordPageComponent
          ),
        title: 'entityTitle',
      },
      {
        path: `${ROUTER_ROUTE_SERVICE}/:metadataUuid`,
        loadComponent: () =>
          import('../record/record-page/record-page.component').then(
            (m) => m.RecordPageComponent
          ),
        title: 'entityTitle',
      },
      {
        path: `${ROUTER_ROUTE_REUSE}/:metadataUuid`,
        loadComponent: () =>
          import('../record/record-page/record-page.component').then(
            (m) => m.RecordPageComponent
          ),
        title: 'entityTitle',
      },
      {
        path: `${ROUTER_ROUTE_ORGANIZATION}/:name`,
        loadComponent: () =>
          import('../organization/organization-page/organization-page.component').then(
            (m) => m.OrganizationPageComponent
          ),
        data: {
          shouldDetach: true,
        },
        title: 'entityTitle',
      },
      { path: '**', redirectTo: '', pathMatch: 'full' },
    ]
  }

  getSearchRoute(): string {
    return `${ROUTER_ROUTE_HOME}/${ROUTER_ROUTE_SEARCH}`
  }

  getOrganizationPageRoute(): string {
    return ROUTER_ROUTE_ORGANIZATION
  }

  getDefaultSort(): SortByField {
    return SortByEnum.RESOURCE_DATE
  }
}
