import { CommonModule } from '@angular/common'
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
  ViewChild,
} from '@angular/core'
import {
  DatasetRecord,
  DatasetTemporalExtent,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ButtonComponent,
  DateRangeInputsComponent,
  CheckToggleComponent,
} from '@geonetwork-ui/ui/inputs'
import {
  DEFAULT_SPATIAL_EXTENT_STYLE,
  MapContainerComponent,
  prioritizePageScroll,
} from '@geonetwork-ui/ui/map'
import { Extent, MapContext } from '@geospatial-sdk/core/dist/model'
import type { MapContextLayerGeojson } from '@geospatial-sdk/core'
import type { Feature } from 'geojson'
import { StacItemsResultGridComponent } from '@geonetwork-ui/ui/elements'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { matDeleteOutline } from '@ng-icons/material-icons/outline'
import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  filter,
  from,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  Subject,
  switchMap,
  take,
  tap,
} from 'rxjs'
import { GetCollectionItemsOptions, StacItem } from '@camptocamp/ogc-client'
import { MdViewFacade } from '../state'
import {
  areSpatialExtentsEqual,
  areTemporalExtentsEqual,
  areFilterStatesEqual,
} from './utils'
import { MapUtilsService } from '@geonetwork-ui/feature/map'
import { PreviousNextButtonsComponent } from '@geonetwork-ui/ui/layout'
import { FetchError } from '@geonetwork-ui/data-fetcher'
import { PopupAlertComponent } from '@geonetwork-ui/ui/widgets'
import {
  bboxToGeometry,
  isHttpUrl,
  to2dBoundingBox,
} from '@geonetwork-ui/util/shared'

const STAC_ITEMS_PER_PAGE = 12
const DEBOUNCE_TIME_MS = 500
const ITEM_EXTENT_STYLE = {
  ...DEFAULT_SPATIAL_EXTENT_STYLE,
  'circle-radius': 4,
  'circle-fill-color': '#0071EB',
  'stroke-color': 'hsla(21, 98%, 53%, 0.98)',
  'stroke-width': 2,
  'fill-color': 'hsla(21, 98%, 53%, 0.15)',
}

export interface StacFilterState {
  temporalExtent: DatasetTemporalExtent | null
  spatialExtent: Extent | null
  isSpatialExtentFilterEnabled: boolean
  pageUrl: string | null
}

@Component({
  selector: 'gn-ui-stac-view',
  templateUrl: './stac-view.component.html',
  styleUrls: ['./stac-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    NgIconComponent,
    TranslateDirective,
    TranslatePipe,
    StacItemsResultGridComponent,
    DateRangeInputsComponent,
    MapContainerComponent,
    CheckToggleComponent,
    PreviousNextButtonsComponent,
    PopupAlertComponent,
    ButtonComponent,
  ],
  viewProviders: [provideIcons({ matDeleteOutline })],
})
export class StacViewComponent implements OnInit, AfterViewInit {
  private dataService = inject(DataService)
  private metadataViewFacade = inject(MdViewFacade)
  private mapUtils = inject(MapUtilsService)
  private translateService = inject(TranslateService)

  @ViewChild('mapContainer') mapContainer: MapContainerComponent

  initialTemporalExtent: DatasetTemporalExtent | null = null
  initialSpatialExtent: Extent | null = null
  resolvedInitialSpatialExtent: Extent | null = null
  initialPageUrl: string
  previousPageUrl: string
  nextPageUrl: string

  error$ = new BehaviorSubject<string | null>(null)
  private readonly mapView$ = new BehaviorSubject<MapContext['view']>(null)
  private readonly hoveredItem$ = new Subject<StacItem | null>()
  filterState$ = new BehaviorSubject<StacFilterState>({
    temporalExtent: null,
    spatialExtent: null,
    isSpatialExtentFilterEnabled: true,
    pageUrl: null,
  })

  isFilterModified$ = this.filterState$.pipe(
    map((filterState) => {
      const isTemporalModified = !areTemporalExtentsEqual(
        filterState.temporalExtent,
        this.initialTemporalExtent
      )

      const isSpatialModified =
        this.resolvedInitialSpatialExtent &&
        filterState.spatialExtent !== null &&
        filterState.isSpatialExtentFilterEnabled &&
        !areSpatialExtentsEqual(
          filterState.spatialExtent,
          this.resolvedInitialSpatialExtent
        )

      return isTemporalModified || isSpatialModified
    }),
    shareReplay({ bufferSize: 1, refCount: false })
  )

  private readonly itemsPage$ = this.filterState$.pipe(
    debounceTime(DEBOUNCE_TIME_MS),
    distinctUntilChanged((prev, curr) => areFilterStatesEqual(prev, curr)),
    switchMap((filterState) => {
      if (filterState.pageUrl === null) {
        return of(null)
      }

      this.error$.next(null)
      return from(
        this.dataService.getItemsFromStacApi(
          filterState.pageUrl,
          this.buildRequestOptions(filterState)
        )
      ).pipe(
        tap((stacDocument) => {
          this.previousPageUrl =
            stacDocument.links?.find((link) => link.rel === 'previous')?.href ||
            null
          this.nextPageUrl =
            stacDocument.links?.find((link) => link.rel === 'next')?.href ||
            null
        }),
        map((document) => ({ document, url: filterState.pageUrl })),
        catchError((err) => {
          this.handleError(err)
          return of(null)
        })
      )
    }),
    shareReplay({ bufferSize: 1, refCount: true })
  )

  private readonly stacBrowserUrl$ = this.metadataViewFacade.metadata$.pipe(
    map((metadata) =>
      metadata && 'onlineResources' in metadata
        ? metadata.onlineResources?.find(
            (resource) =>
              resource.type === 'link' &&
              resource.role === 'stac-browser' &&
              isHttpUrl(resource.url?.href)
          )?.url
        : undefined
    ),
    distinctUntilChanged(
      (previous, current) => previous?.href === current?.href
    )
  )

  readonly items$ = combineLatest([this.itemsPage$, this.stacBrowserUrl$]).pipe(
    map(([page, browserUrl]) =>
      (page?.document.features ?? []).map((item) => ({
        ...item,
        stacItemUrl: this.getItemUrl(item, browserUrl),
      }))
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  )

  private readonly collectionExtentLayer$ = this.itemsPage$.pipe(
    map(
      (page) =>
        page && this.dataService.getStacParentUrl(page.url, page.document)
    ),
    filter(Boolean),
    distinctUntilChanged(),
    switchMap((url) =>
      from(this.dataService.getStacCollectionExtent(url)).pipe(
        map((bbox) =>
          bbox ? this.mapUtils.getStacCollectionExtentLayer(bbox) : null
        ),
        catchError(() => of(null))
      )
    ),
    startWith(null)
  )

  private readonly itemExtentLayers$ = this.items$.pipe(
    switchMap((items) => {
      const footprints = new Map<StacItem, Feature>()
      for (const item of items) {
        if (!item.bbox) continue

        footprints.set(item, {
          type: 'Feature',
          geometry: bboxToGeometry(to2dBoundingBox(item.bbox)),
          properties: { stacItemUrl: item.stacItemUrl },
        })
      }

      const features = [...footprints.values()]
      const layer: MapContextLayerGeojson = {
        type: 'geojson',
        id: 'stac-item-extents',
        label: 'Spatial extents',
        data: { type: 'FeatureCollection', features },
        clickable: features.some(
          (feature) => !!feature.properties?.stacItemUrl
        ),
        style: ITEM_EXTENT_STYLE,
      }
      const layers = footprints.size ? [layer] : []

      return this.hoveredItem$.pipe(
        startWith(null),
        map((item) => {
          const footprint = item && footprints.get(item)
          if (!footprint) return layers

          return [
            ...layers,
            {
              ...layer,
              id: 'stac-item-highlight',
              data: { type: 'FeatureCollection', features: [footprint] },
              clickable: !!footprint.properties?.stacItemUrl,
              style: {
                ...ITEM_EXTENT_STYLE,
                'stroke-color': 'rgba(235, 12, 12, 0.86)',
                'fill-color': 'rgba(235, 12, 12, 0.43)',
                'circle-fill-color': 'red',
              },
            } satisfies MapContextLayerGeojson,
          ]
        })
      )
    }),
    startWith([])
  )

  readonly mapContext$: Observable<MapContext> = combineLatest([
    this.mapView$,
    this.itemExtentLayers$,
    this.collectionExtentLayer$,
  ]).pipe(
    map(([view, itemLayers, collectionLayer]) => ({
      view,
      layers: collectionLayer ? [collectionLayer, ...itemLayers] : itemLayers,
    }))
  )

  ngOnInit() {
    this.metadataViewFacade.metadata$
      .pipe(
        take(1),
        map((metadata) => {
          const temporalExtents =
            metadata?.kind === 'dataset'
              ? (metadata as DatasetRecord).temporalExtents
              : []

          const temporalExtent =
            temporalExtents.length > 0
              ? temporalExtents[0]
              : ({
                  start: null,
                  end: null,
                } as DatasetTemporalExtent)

          const spatialExtent = this.mapUtils.getRecordExtent(metadata)
          return { temporalExtent, spatialExtent }
        })
      )
      .subscribe(({ temporalExtent, spatialExtent }) => {
        this.initialTemporalExtent = temporalExtent
        this.initialSpatialExtent = spatialExtent

        this.filterState$.next({
          ...this.filterState$.value,
          temporalExtent: this.initialTemporalExtent,
        })

        this.mapView$.next({ extent: spatialExtent })
      })

    this.metadataViewFacade.stacLinks$
      .pipe(
        take(1),
        map((links) => (links && links.length > 0 ? links[0] : null))
      )
      .subscribe((link) => {
        if (link) {
          this.initialPageUrl = link.url.href
          this.filterState$.next({
            ...this.filterState$.value,
            pageUrl: link.url.href,
          })
        }
      })
  }

  async ngAfterViewInit() {
    const map = await this.mapContainer.openlayersMap
    prioritizePageScroll(map.getInteractions())
  }

  onItemHover(item: StacItem | null) {
    this.hoveredItem$.next(item)
  }

  private getItemUrl(
    { id }: StacItem,
    browserUrl: URL | undefined
  ): string | null {
    if (!browserUrl || !id) return null

    const url = new URL(browserUrl.href)
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/items/${encodeURIComponent(id)}`
    return url.href
  }

  onFootprintClick(features: Feature[]) {
    for (const { properties } of features) {
      const url: unknown = properties?.stacItemUrl
      if (isHttpUrl(url)) {
        window.open(url, '_blank', 'noopener')
        return
      }
    }
  }

  onTemporalExtentChange(extent: DatasetTemporalExtent | null) {
    this.filterState$.next({
      ...this.filterState$.value,
      temporalExtent: extent,
      pageUrl: this.initialPageUrl,
    })
  }

  onSpatialExtentChange(extent: Extent) {
    this.filterState$.next({
      ...this.filterState$.value,
      spatialExtent: extent,
      pageUrl: this.initialPageUrl,
    })
  }

  onResolvedMapExtentChange(extent: Extent) {
    this.resolvedInitialSpatialExtent = extent
  }

  onSpatialFilterToggle(enabled: boolean) {
    this.filterState$.next({
      ...this.filterState$.value,
      isSpatialExtentFilterEnabled: enabled,
      pageUrl: this.initialPageUrl,
    })
  }

  onResetFilters() {
    this.mapView$.next({ extent: this.initialSpatialExtent })

    this.filterState$.next({
      temporalExtent: this.initialTemporalExtent,
      spatialExtent: this.resolvedInitialSpatialExtent,
      isSpatialExtentFilterEnabled: true,
      pageUrl: this.initialPageUrl,
    })
  }

  private buildRequestOptions(
    filterState: StacFilterState
  ): GetCollectionItemsOptions {
    const options: GetCollectionItemsOptions = {
      limit: STAC_ITEMS_PER_PAGE,
    }

    if (
      filterState.temporalExtent &&
      (filterState.temporalExtent.start || filterState.temporalExtent.end)
    ) {
      options.datetime = {
        ...(filterState.temporalExtent.start && {
          start: filterState.temporalExtent.start,
        }),
        ...(filterState.temporalExtent.end && {
          end: filterState.temporalExtent.end,
        }),
      }
    }

    if (filterState.isSpatialExtentFilterEnabled && filterState.spatialExtent) {
      options.bbox = filterState.spatialExtent
    }

    return options
  }

  handleError(error: FetchError | Error | string) {
    if (error instanceof FetchError) {
      this.error$.next(
        this.translateService.instant(`dataset.error.${error.type}`, {
          info: error.info,
        })
      )
      console.warn(error.message)
    } else if (error instanceof Error) {
      this.error$.next(this.translateService.instant(error.message))
      console.warn(error.stack || error)
    } else {
      this.error$.next(this.translateService.instant(error))
      console.warn(error)
    }
  }

  // Paginable API
  get isFirstPage() {
    return this.previousPageUrl == null
  }
  get isLastPage() {
    return this.nextPageUrl == null
  }
  goToNextPage() {
    this.filterState$.next({
      ...this.filterState$.value,
      pageUrl: this.nextPageUrl,
    })
  }
  goToPrevPage() {
    this.filterState$.next({
      ...this.filterState$.value,
      pageUrl: this.previousPageUrl,
    })
  }
}
