import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing'
import { StacViewComponent } from './stac-view.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import {
  DatasetTemporalExtent,
  DatasetRecord,
} from '@geonetwork-ui/common/domain/model/record'
import { of } from 'rxjs'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { MdViewFacade } from '../state'
import { TranslateService } from '@ngx-translate/core'
import { FetchError } from '@geonetwork-ui/data-fetcher'
import { MockBuilder, MockProvider, ngMocks } from 'ng-mocks'
import { MapUtilsService } from '@geonetwork-ui/feature/map'
import { Extent } from '@geospatial-sdk/core/dist/model'
import { Component, Input, output } from '@angular/core'
import { MapContext } from '@geospatial-sdk/core'
import type { Feature, FeatureCollection } from 'geojson'
import { MapContainerComponent } from '@geonetwork-ui/ui/map'
import { Collection } from 'ol'
import { Interaction } from 'ol/interaction.js'
import { StacItemsResultGridComponent } from '@geonetwork-ui/ui/elements'
import { bboxToGeometry } from '@geonetwork-ui/util/shared'

const STAC_ITEMS_PER_PAGE = 12

jest.mock('@geonetwork-ui/ui/map', () => ({
  ...jest.requireActual('@geonetwork-ui/ui/map'),
  prioritizePageScroll: jest.fn(),
}))

class OpenLayersMapMock {
  _size = undefined
  updateSize() {
    this._size = [100, 100]
  }
  getSize() {
    return this._size
  }
  getInteractions() {
    return new InteractionsMock()
  }
}

class InteractionsMock extends Collection<Interaction> {}

@Component({
  selector: 'gn-ui-map-container',
  template: '<div></div>',
  standalone: true,
})
export class MockMapContainerComponent {
  @Input() context: MapContext
  readonly featuresClick = output<Feature[]>()
  openlayersMap = Promise.resolve(new OpenLayersMapMock())
}

describe('StacViewComponent', () => {
  let component: StacViewComponent
  let fixture: ComponentFixture<StacViewComponent>

  function createTestComponent(): StacViewComponent {
    fixture = TestBed.createComponent(StacViewComponent)
    component = fixture.componentInstance

    component.ngOnInit()
    fixture.detectChanges()

    component.onResolvedMapExtentChange(mockInitialResolvedSpatialExtent)

    fixture.detectChanges()

    return component
  }

  const mockTemporalExtent: DatasetTemporalExtent = {
    start: new Date('2020-01-01T00:00:00Z'),
    end: new Date('2023-12-31T23:59:59Z'),
  }

  const mockDatasetRecord: DatasetRecord = {
    kind: 'dataset',
    temporalExtents: [mockTemporalExtent],
  } as DatasetRecord

  const mockStacDocument = {
    features: [
      {
        id: 'item1',
        properties: { datetime: '2023-01-01T00:00:00Z' },
      },
      {
        id: 'item2',
        properties: { datetime: '2023-01-02T00:00:00Z' },
      },
    ],
    links: [
      { rel: 'previous', href: 'http://example.com/page1' },
      { rel: 'next', href: 'http://example.com/page3' },
    ],
  }

  const mockStacLink = {
    url: { href: 'http://example.com/stac' },
    name: 'STAC API',
    description: 'Mock STAC API link',
    type: 'stac-api',
    accessServiceProtocol: 'http',
  }

  const mockInitialSpatialExtent = [1, 2, 3, 4] as [
    number,
    number,
    number,
    number,
  ]
  const mockInitialResolvedSpatialExtent = [10, 20, 30, 40] as [
    number,
    number,
    number,
    number,
  ]

  beforeEach(() =>
    MockBuilder(StacViewComponent)
      .keep(StacItemsResultGridComponent)
      .replace(MapContainerComponent, MockMapContainerComponent)
  )

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        MockProvider(DataService, {
          getItemsFromStacApi: jest
            .fn()
            .mockReturnValue(Promise.resolve(mockStacDocument)),
          getStacParentUrl: DataService.prototype.getStacParentUrl,
          getStacCollectionExtent: jest.fn().mockResolvedValue(null),
        }),
        MockProvider(MdViewFacade, {
          metadata$: of(mockDatasetRecord),
          stacLinks$: of([mockStacLink] as unknown as never[]),
        }),
        MockProvider(MapUtilsService, {
          getRecordExtent: jest.fn().mockReturnValue(mockInitialSpatialExtent),
          getStacCollectionExtentLayer:
            MapUtilsService.prototype.getStacCollectionExtentLayer,
        }),
        MockProvider(TranslateService, {
          instant: jest.fn().mockImplementation((key) => `translated:${key}`),
        }),
      ],
    }).compileComponents()
  })

  afterEach(() => {
    component = null
    fixture = null

    jest.clearAllMocks()
    jest.restoreAllMocks()
  })

  it('should create', () => {
    component = createTestComponent()

    expect(component).toBeTruthy()
  })

  describe('ngOnInit', () => {
    it('should initialize temporal extent from metadata', () => {
      component = createTestComponent()

      expect(component.initialTemporalExtent).toEqual(mockTemporalExtent)
      expect(component.filterState$.value.temporalExtent).toEqual(
        mockTemporalExtent
      )
    })

    it('should initialize spatial extent from metadata and set map context', () => {
      component = createTestComponent()

      expect(component.initialSpatialExtent).toEqual(mockInitialSpatialExtent)
      expect(ngMocks.findInstance(MockMapContainerComponent).context).toEqual({
        layers: [],
        view: {
          extent: mockInitialSpatialExtent,
        },
      })
    })

    it('should initialize with default temporal extent when no temporal extents exist', () => {
      const recordWithoutExtents = { ...mockDatasetRecord, temporalExtents: [] }
      const facade = ngMocks.findInstance(MdViewFacade)
      facade.metadata$ = of(recordWithoutExtents)

      component = createTestComponent()

      expect(component.initialTemporalExtent).toEqual({
        start: null,
        end: null,
      })
      expect(component.filterState$.value.temporalExtent).toEqual({
        start: null,
        end: null,
      })
    })

    it('should set current page URL from STAC links', () => {
      component = createTestComponent()

      expect(component.filterState$.value.pageUrl).toBe(
        'http://example.com/stac'
      )
    })
  })

  describe('onTemporalExtentChange', () => {
    it('should update current temporal extent', () => {
      component = createTestComponent()

      const newExtent: DatasetTemporalExtent = {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      }
      component.onTemporalExtentChange(newExtent)

      expect(component.filterState$.value.temporalExtent).toEqual(newExtent)
    })
  })

  describe('onSpatialExtentChange', () => {
    it('should update current spatial extent', () => {
      component = createTestComponent()

      const newExtent = [5, 6, 7, 8] as [number, number, number, number]
      component.onSpatialExtentChange(newExtent)

      expect(component.filterState$.value.spatialExtent).toEqual(newExtent)
    })
  })

  describe('onResolvedMapExtentChange', () => {
    it('should update resolved initial spatial extent', () => {
      component = createTestComponent()

      const resolvedExtent = [9, 10, 11, 12] as [number, number, number, number]
      component.onResolvedMapExtentChange(resolvedExtent)

      expect(component.resolvedInitialSpatialExtent).toEqual(resolvedExtent)
    })
  })

  describe('onSpatialFilterToggle', () => {
    it('should enable spatial filter', () => {
      component = createTestComponent()

      component.onSpatialFilterToggle(true)

      expect(component.filterState$.value.isSpatialExtentFilterEnabled).toBe(
        true
      )
    })

    it('should disable spatial filter', () => {
      component = createTestComponent()

      component.onSpatialFilterToggle(false)

      expect(component.filterState$.value.isSpatialExtentFilterEnabled).toBe(
        false
      )
    })
  })

  describe('isFilterModified$', () => {
    it('should be true when temporal filter start date is changed', (done) => {
      component = createTestComponent()

      component.onTemporalExtentChange({
        start: new Date('2024-01-01'),
        end: mockTemporalExtent.end,
      })

      component.isFilterModified$.subscribe((isModified) => {
        expect(isModified).toBe(true)
        done()
      })
    })

    it('should be true when temporal filter end date is changed', (done) => {
      component = createTestComponent()

      component.onTemporalExtentChange({
        start: mockTemporalExtent.start,
        end: new Date('2024-12-31'),
      })

      component.isFilterModified$.subscribe((isModified) => {
        expect(isModified).toBe(true)
        done()
      })
    })

    it('should be true when temporal extent has changed', (done) => {
      component = createTestComponent()

      component.onTemporalExtentChange({
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      })

      component.isFilterModified$.subscribe((isModified) => {
        expect(isModified).toBe(true)
        done()
      })
    })

    it('should be true when spatial extent has changed and filter is enabled', (done) => {
      component = createTestComponent()

      component.onSpatialExtentChange([5, 6, 7, 8] as Extent)

      component.isFilterModified$.subscribe((isModified) => {
        expect(isModified).toBe(true)
        done()
      })
    })

    it('should be false when spatial filter is disabled and only spatial extent changed', (done) => {
      component = createTestComponent()

      component.onSpatialFilterToggle(false)
      component.onSpatialExtentChange([5, 6, 7, 8] as Extent)

      component.isFilterModified$.subscribe((isModified) => {
        expect(isModified).toBe(false)
        done()
      })
    })
  })

  describe('onResetFilters', () => {
    it('should reset temporal extent to initialPageUrl value', () => {
      component = createTestComponent()

      component.onTemporalExtentChange({
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      })

      component.onResetFilters()

      expect(component.filterState$.value.temporalExtent).toEqual(
        mockTemporalExtent
      )
    })

    it('should reset pageUrl to initialPageUrl in filterState$', () => {
      component = createTestComponent()

      component.nextPageUrl = 'http://example.com/stac?page=2'

      component.goToNextPage()
      expect(component.filterState$.value.pageUrl).toBe(
        'http://example.com/stac?page=2'
      )

      component.onResetFilters()

      expect(component.filterState$.value.pageUrl).toBe(
        component.initialPageUrl
      )
    })

    it('should reset spatial extent and map context when spatial filter is enabled', () => {
      component = createTestComponent()
      component.onSpatialFilterToggle(true)
      component.onSpatialExtentChange([5, 6, 7, 8] as Extent)

      component.onResetFilters()

      fixture.detectChanges()

      expect(component.filterState$.value.spatialExtent).toEqual(
        mockInitialResolvedSpatialExtent
      )
      expect(ngMocks.findInstance(MockMapContainerComponent).context).toEqual({
        layers: [],
        view: {
          extent: mockInitialSpatialExtent,
        },
      })
    })

    it('should reset spatial extent and enable spatial filter even when it was disabled', () => {
      component = createTestComponent()
      component.onSpatialFilterToggle(false)
      component.onSpatialExtentChange([5, 6, 7, 8] as Extent)

      component.onResetFilters()

      expect(component.filterState$.value.isSpatialExtentFilterEnabled).toBe(
        true
      )
      expect(component.filterState$.value.spatialExtent).toEqual(
        mockInitialResolvedSpatialExtent
      )
    })

    it('should only trigger one API call when resetting from modified spatial extent', fakeAsync(() => {
      component = createTestComponent()

      const dataService = ngMocks.findInstance(DataService)
      const apiSpy = jest.spyOn(dataService, 'getItemsFromStacApi')

      // Modify spatial extent (zoom in)
      const bbox = [5, 6, 7, 8] as Extent
      component.onSpatialExtentChange(bbox)
      tick(500)

      expect(apiSpy).toHaveBeenCalledTimes(1)
      expect(apiSpy).toHaveBeenCalledWith(
        'http://example.com/stac',
        expect.objectContaining({
          limit: STAC_ITEMS_PER_PAGE,
          datetime: {
            start: mockTemporalExtent.start,
            end: mockTemporalExtent.end,
          },
          bbox: bbox,
        })
      )

      apiSpy.mockClear()
      component.onResetFilters()
      tick(500)

      // Should only have been called once with initial resolved spatial extent
      expect(apiSpy).toHaveBeenCalledTimes(1)
      expect(apiSpy).toHaveBeenCalledWith(
        'http://example.com/stac',
        expect.objectContaining({
          limit: STAC_ITEMS_PER_PAGE,
          bbox: mockInitialResolvedSpatialExtent,
          datetime: {
            start: mockTemporalExtent.start,
            end: mockTemporalExtent.end,
          },
        })
      )
    }))

    it('should only trigger one API call when resetting both temporal and spatial filters', fakeAsync(() => {
      component = createTestComponent()

      const dataService = ngMocks.findInstance(DataService)
      const apiSpy = jest.spyOn(dataService, 'getItemsFromStacApi')

      // Modify both spatial extent (zoom in) and temporal extent
      const bbox = [5, 6, 7, 8] as Extent
      const newTemporalExtent = {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      }
      component.onSpatialExtentChange(bbox)
      component.onTemporalExtentChange(newTemporalExtent)
      tick(500)

      expect(apiSpy).toHaveBeenCalledTimes(1)
      expect(apiSpy).toHaveBeenCalledWith(
        mockStacLink.url.href,
        expect.objectContaining({
          limit: STAC_ITEMS_PER_PAGE,
          bbox: bbox,
          datetime: newTemporalExtent,
        })
      )

      apiSpy.mockClear()
      component.onResetFilters()
      tick(500)

      // Should only have been called once with both filters reset
      expect(apiSpy).toHaveBeenCalledTimes(1)
      expect(apiSpy).toHaveBeenCalledWith(
        mockStacLink.url.href,
        expect.objectContaining({
          limit: STAC_ITEMS_PER_PAGE,
          bbox: mockInitialResolvedSpatialExtent,
          datetime: mockTemporalExtent,
        })
      )
    }))

    it('should only trigger one API call when resetting filters after changing temporal, spatial, and navigating to next page', fakeAsync(() => {
      component = createTestComponent()

      const dataService = ngMocks.findInstance(DataService)
      const apiSpy = jest.spyOn(dataService, 'getItemsFromStacApi')

      // Step 1: Change temporal extent
      component.onTemporalExtentChange({
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      })

      // Step 2: Change spatial extent (zoom in)
      component.onSpatialExtentChange([5, 6, 7, 8] as Extent)
      tick(500)

      expect(apiSpy).toHaveBeenCalledTimes(1)

      // Step 3: Navigate to next page
      component.nextPageUrl = 'http://example.com/stac?page=2'
      component.goToNextPage()
      tick(500)

      expect(apiSpy).toHaveBeenCalledTimes(2)

      // Step 4: Reset filters
      component.onResetFilters()
      tick(500)

      // Should only have been called one more time, not twice
      expect(apiSpy).toHaveBeenCalledTimes(3)
      expect(apiSpy).toHaveBeenLastCalledWith(
        'http://example.com/stac',
        expect.objectContaining({
          limit: STAC_ITEMS_PER_PAGE,
          bbox: mockInitialResolvedSpatialExtent,
          datetime: mockTemporalExtent,
        })
      )
    }))
  })

  describe('handleError', () => {
    it('should handle FetchError', () => {
      component = createTestComponent()

      const fetchError = new FetchError('http', 'NETWORK_ERROR', 404)
      component.handleError(fetchError)

      const translateService = ngMocks.findInstance(TranslateService)
      expect(translateService.instant).toHaveBeenCalledWith(
        'dataset.error.http',
        { info: 'NETWORK_ERROR' }
      )
      expect(component.error$.value).toBe('translated:dataset.error.http')
    })

    it('should handle generic Error', () => {
      component = createTestComponent()

      const genericError = new Error('Test error message')
      component.handleError(genericError)

      const translateService = ngMocks.findInstance(TranslateService)
      expect(translateService.instant).toHaveBeenCalledWith(
        'Test error message'
      )
      expect(component.error$.value).toBe('translated:Test error message')
    })

    it('should handle string error', () => {
      component = createTestComponent()

      const stringError = 'String error message'
      component.handleError(stringError)

      const translateService = ngMocks.findInstance(TranslateService)
      expect(translateService.instant).toHaveBeenCalledWith(stringError)
      expect(component.error$.value).toBe('translated:String error message')
    })

    it('should clear error when making a new API call', (done) => {
      component = createTestComponent()
      component.error$.next('Previous error')

      component.onTemporalExtentChange(null)

      component.items$.subscribe(() => {
        expect(component.error$.value).toBe(null)
        done()
      })
    })
  })

  it.each([undefined, 'javascript:void(0)'])(
    'disables card and footprint links when the browser URL is %p',
    fakeAsync((browserUrl) => {
      TestBed.inject(MdViewFacade).metadata$ = of({
        ...mockDatasetRecord,
        onlineResources: browserUrl
          ? [{ type: 'link', role: 'stac-browser', url: new URL(browserUrl) }]
          : [],
      })
      const open = jest.spyOn(window, 'open').mockImplementation(() => null)
      const dataService = TestBed.inject(DataService)
      jest.mocked(dataService.getItemsFromStacApi).mockResolvedValueOnce({
        ...mockStacDocument,
        type: 'FeatureCollection',
        features: [
          {
            ...mockStacDocument.features[0],
            collection: 'collection',
            type: 'Feature',
            geometry: null,
            links: [],
            bbox: [1, 2, 3, 4],
          },
        ],
      })

      createTestComponent()
      tick(500)
      fixture.detectChanges()

      const card = ngMocks.find('[data-test="stac-item-card"]').nativeElement
      expect(card.hasAttribute('href')).toBe(false)
      const map = ngMocks.findInstance(MockMapContainerComponent)
      const [layer] = map.context.layers as { data: FeatureCollection }[]
      expect(layer).toMatchObject({
        id: 'stac-item-extents',
        clickable: false,
      })
      map.featuresClick.emit(layer.data.features)
      expect(open).not.toHaveBeenCalled()
    })
  )

  it.each([
    '/collections/dinamis-openspot-6-7',
    '/collections/dinamis-openspot-6-7/',
  ])(
    'uses the browser marked in the record for cards and footprints (%s)',
    fakeAsync((path: string) => {
      const browserUrl = new URL(`https://browser.example.org${path}?lang=fr`)
      TestBed.inject(MdViewFacade).metadata$ = of({
        ...mockDatasetRecord,
        onlineResources: [
          {
            type: 'link',
            name: 'browser',
            url: new URL('https://example.org/docs'),
          },
          {
            type: 'link',
            role: 'stac-browser',
            name: 'Navigateur',
            url: browserUrl,
          },
        ],
      })
      const dataService = TestBed.inject(DataService)
      jest.mocked(dataService.getItemsFromStacApi).mockResolvedValueOnce({
        ...mockStacDocument,
        type: 'FeatureCollection',
        features: [
          {
            ...mockStacDocument.features[0],
            id: 'item/1',
            type: 'Feature',
            geometry: null,
            links: [],
            bbox: [1, 2, 3, 4],
          },
        ],
      })
      const open = jest.spyOn(window, 'open').mockImplementation(() => null)

      createTestComponent()
      tick(500)
      fixture.detectChanges()

      const url =
        'https://browser.example.org/collections/dinamis-openspot-6-7/items/item%2F1?lang=fr'
      const card = ngMocks.find('[data-test="stac-item-card"]').nativeElement
      expect(card.getAttribute('href')).toBe(url)
      const map = ngMocks.findInstance(MockMapContainerComponent)
      const [layer] = map.context.layers as { data: FeatureCollection }[]
      expect(layer).toMatchObject({ clickable: true })
      map.featuresClick.emit(layer.data.features)
      expect(open).toHaveBeenCalledWith(url, '_blank', 'noopener')
      expect(browserUrl.pathname).toBe(path)
    })
  )

  it('links cards and footprints to the same items and keeps the collection extent across hover and pagination', fakeAsync(() => {
    const browserUrl = 'https://stac.example.org/collections/collection'
    TestBed.inject(MdViewFacade).metadata$ = of({
      ...mockDatasetRecord,
      onlineResources: [
        { type: 'link', role: 'stac-browser', url: new URL(browserUrl) },
      ],
    })
    const open = jest.spyOn(window, 'open').mockImplementation(() => null)
    const dataService = TestBed.inject(DataService)
    jest
      .mocked(dataService.getStacCollectionExtent)
      .mockResolvedValueOnce([0, 0, 8, 8])
    jest.mocked(dataService.getItemsFromStacApi).mockResolvedValueOnce({
      ...mockStacDocument,
      links: [
        ...mockStacDocument.links,
        { rel: 'parent', href: './collection' },
        { rel: 'parent', href: './other-collection' },
      ],
      type: 'FeatureCollection',
      features: [
        {
          ...mockStacDocument.features[0],
          collection: 'first-collection',
          type: 'Feature',
          geometry: null,
          links: [],
          bbox: [1, 2, 50, 3, 4, 100],
        },
        {
          ...mockStacDocument.features[1],
          collection: 'second collection',
          id: 'item/2',
          type: 'Feature',
          geometry: null,
          links: [],
          bbox: [5, 6, 7, 8],
        },
        {
          ...mockStacDocument.features[1],
          id: 'item-without-bbox',
          collection: 'second collection',
          type: 'Feature',
          geometry: null,
          links: [],
        },
      ],
    })
    jest.mocked(dataService.getItemsFromStacApi).mockResolvedValueOnce({
      ...mockStacDocument,
      type: 'FeatureCollection',
      features: [],
    })

    component = createTestComponent()
    tick(500)
    fixture.detectChanges()

    const map = ngMocks.findInstance(MockMapContainerComponent)
    const initialView = map.context.view
    const [collectionLayer, baseLayer] = map.context.layers as {
      data: FeatureCollection
    }[]
    expect(collectionLayer).toEqual(
      expect.objectContaining({
        id: 'stac-collection-extent',
        clickable: false,
        style: expect.objectContaining({ 'stroke-color': '#1680f9' }),
        data: {
          type: 'FeatureCollection',
          features: [
            expect.objectContaining({ geometry: bboxToGeometry([0, 0, 8, 8]) }),
          ],
        },
      })
    )
    expect(map.context.layers).toEqual([
      collectionLayer,
      expect.objectContaining({
        type: 'geojson',
        clickable: true,
        data: {
          type: 'FeatureCollection',
          features: [
            expect.objectContaining({
              geometry: {
                type: 'Polygon',
                coordinates: [
                  [
                    [1, 2],
                    [1, 4],
                    [3, 4],
                    [3, 2],
                    [1, 2],
                  ],
                ],
              },
            }),
            expect.objectContaining({
              geometry: {
                type: 'Polygon',
                coordinates: [
                  [
                    [5, 6],
                    [5, 8],
                    [7, 8],
                    [7, 6],
                    [5, 6],
                  ],
                ],
              },
            }),
          ],
        },
      }),
    ])

    map.featuresClick.emit(collectionLayer.data.features)
    expect(open).not.toHaveBeenCalled()

    map.featuresClick.emit(baseLayer.data.features)
    expect(open).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenLastCalledWith(
      `${browserUrl}/items/item1`,
      '_blank',
      'noopener'
    )

    const [firstCard, secondCard, cardWithoutBbox] = ngMocks.findAll(
      'a[data-test="stac-item-card"]'
    )
    expect(firstCard.nativeElement.getAttribute('href')).toBe(
      `${browserUrl}/items/item1`
    )
    expect(secondCard.nativeElement.getAttribute('href')).toBe(
      `${browserUrl}/items/item%2F2`
    )
    expect(secondCard.nativeElement.getAttribute('target')).toBe('_blank')
    expect(secondCard.nativeElement.getAttribute('rel')).toBe('noopener')
    expect(cardWithoutBbox.nativeElement.getAttribute('href')).toBe(
      `${browserUrl}/items/item-without-bbox`
    )
    secondCard.nativeElement.dispatchEvent(new MouseEvent('mouseenter'))
    fixture.detectChanges()

    expect(map.context.layers).toEqual([
      collectionLayer,
      baseLayer,
      expect.objectContaining({
        clickable: true,
        style: expect.objectContaining({
          'stroke-color': 'rgba(235, 12, 12, 0.86)',
        }),
        data: {
          type: 'FeatureCollection',
          features: [
            expect.objectContaining({ geometry: bboxToGeometry([5, 6, 7, 8]) }),
          ],
        },
      }),
    ])
    expect(map.context.layers[1]).toBe(baseLayer)
    expect(map.context.view).toBe(initialView)

    const highlight = map.context.layers[2] as { data: FeatureCollection }
    map.featuresClick.emit(highlight.data.features)
    expect(open).toHaveBeenCalledTimes(2)
    expect(open).toHaveBeenLastCalledWith(
      `${browserUrl}/items/item%2F2`,
      '_blank',
      'noopener'
    )

    secondCard.nativeElement.dispatchEvent(new MouseEvent('mouseleave'))
    fixture.detectChanges()
    expect(map.context.layers).toEqual([collectionLayer, baseLayer])

    secondCard.nativeElement.dispatchEvent(new MouseEvent('mouseenter'))
    fixture.detectChanges()
    component.goToNextPage()
    tick(500)
    fixture.detectChanges()

    expect(map.context.layers).toEqual([collectionLayer])
    expect(map.context.view).toBe(initialView)
    expect(dataService.getItemsFromStacApi).toHaveBeenCalledTimes(2)
    expect(dataService.getStacCollectionExtent).toHaveBeenCalledTimes(1)
    expect(dataService.getStacCollectionExtent).toHaveBeenCalledWith(
      'http://example.com/collection'
    )
  }))

  describe('pagination', () => {
    describe('isFirstPage', () => {
      it('should return true when previousPageUrl is null', () => {
        component = createTestComponent()
        component.previousPageUrl = null
        expect(component.isFirstPage).toBe(true)
      })

      it('should return false when previousPageUrl is not null', () => {
        component = createTestComponent()
        component.previousPageUrl = 'http://example.com/page1'

        expect(component.isFirstPage).toBe(false)
      })
    })

    describe('isLastPage', () => {
      it('should return true when nextPageUrl is null', () => {
        component = createTestComponent()
        component.nextPageUrl = null

        expect(component.isLastPage).toBe(true)
      })

      it('should return false when nextPageUrl is not null', () => {
        component = createTestComponent()
        component.nextPageUrl = 'http://example.com/page3'

        expect(component.isLastPage).toBe(false)
      })
    })

    describe('goToNextPage', () => {
      it('should update filterState$.pageUrl with nextPageUrl', () => {
        component = createTestComponent()
        component.nextPageUrl = 'http://example.com/page3'

        component.goToNextPage()

        expect(component.filterState$.value.pageUrl).toBe(
          'http://example.com/page3'
        )
      })
    })

    describe('goToPrevPage', () => {
      it('should update filterState$.pageUrl with previousPageUrl', () => {
        component = createTestComponent()
        component.previousPageUrl = 'http://example.com/page1'

        component.goToPrevPage()

        expect(component.filterState$.value.pageUrl).toBe(
          'http://example.com/page1'
        )
      })
    })
  })
})
