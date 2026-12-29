import {
  APP_BASE_HREF,
  HashLocationStrategy,
  LocationStrategy,
  PathLocationStrategy,
} from '@angular/common'
import { TestBed } from '@angular/core/testing'
import { RECORD_DATASET_URL_TOKEN } from '@geonetwork-ui/feature/search'
import { ORGANIZATION_PAGE_URL_TOKEN } from '@geonetwork-ui/feature/catalog'
import { DATAHUB_CONFIG_PROVIDERS } from './app.providers'

describe('DATAHUB_CONFIG_PROVIDERS', () => {
  function getLinks(
    strategy: typeof PathLocationStrategy | typeof HashLocationStrategy,
    baseHref: string
  ) {
    TestBed.configureTestingModule({
      providers: [
        DATAHUB_CONFIG_PROVIDERS,
        { provide: LocationStrategy, useClass: strategy },
        { provide: APP_BASE_HREF, useValue: baseHref },
      ],
    })
    return [
      TestBed.inject(RECORD_DATASET_URL_TOKEN),
      TestBed.inject(ORGANIZATION_PAGE_URL_TOKEN),
    ]
  }

  it('links to the pages below the address of the application', () => {
    expect(getLinks(PathLocationStrategy, '/datahub/')).toEqual([
      '/datahub/dataset/${uuid}',
      '/datahub/organization/${name}',
    ])
  })

  it('links to the pages after a hash in the web component', () => {
    expect(getLinks(HashLocationStrategy, '')).toEqual([
      '#/dataset/${uuid}',
      '#/organization/${name}',
    ])
  })
})
