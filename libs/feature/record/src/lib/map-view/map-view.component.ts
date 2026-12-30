import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  ViewChild,
  inject,
} from '@angular/core'
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { MapUtilsService } from '@geonetwork-ui/feature/map'
import { getLinkId, getLinkLabel } from '@geonetwork-ui/util/shared'
import { WmsEndpoint, LayerStyle } from '@camptocamp/ogc-client'
import {
  BehaviorSubject,
  combineLatest,
  EMPTY,
  from,
  Observable,
  of,
  startWith,
  throwError,
  withLatestFrom,
} from 'rxjs'
import {
  catchError,
  distinctUntilChanged,
  finalize,
  map,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs/operators'
import { MdViewFacade } from '../state/mdview.facade'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import {
  DatasetOnlineResource,
  DatasetServiceDistribution,
} from '@geonetwork-ui/common/domain/model/record'
import {
  createViewFromLayer,
  MapContext,
  MapContextLayer,
  MapContextLayerWms,
  SourceLoadErrorEvent,
} from '@geospatial-sdk/core'
import {
  FeatureDetailComponent,
  MapContainerComponent,
  MapLegendComponent,
  prioritizePageScroll,
} from '@geonetwork-ui/ui/map'
import { Feature } from 'geojson'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import { matClose } from '@ng-icons/material-icons/baseline'
import { CommonModule } from '@angular/common'
import {
  ButtonComponent,
  DropdownSelectorComponent,
} from '@geonetwork-ui/ui/inputs'
import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { ExternalViewerButtonComponent } from '../external-viewer-button/external-viewer-button.component'
import {
  LoadingMaskComponent,
  PopupAlertComponent,
} from '@geonetwork-ui/ui/widgets'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import { FetchError } from '@geonetwork-ui/data-fetcher'
import { DatavizConfigModel } from '@geonetwork-ui/common/domain/model'
import { MdViewService } from '../service/mdview.service'

marker('map.dropdown.placeholder')
marker('wfs.feature.limit')
marker('dataset.error.restrictedAccess')
marker('map.select.style')
marker('map.style.default')

@Component({
  selector: 'gn-ui-map-view',
  templateUrl: './map-view.component.html',
  styleUrls: ['./map-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    DropdownSelectorComponent,
    MapContainerComponent,
    FeatureDetailComponent,
    PopupAlertComponent,
    TranslateDirective,
    TranslatePipe,
    LoadingMaskComponent,
    NgIconComponent,
    ExternalViewerButtonComponent,
    ButtonComponent,
    MapLegendComponent,
  ],
  viewProviders: [
    provideIcons({ matClose }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class MapViewComponent implements AfterViewInit {
  private mdViewFacade = inject(MdViewFacade)
  private mapUtils = inject(MapUtilsService)
  private dataService = inject(DataService)
  private changeRef = inject(ChangeDetectorRef)
  private translateService = inject(TranslateService)
  private mdViewService = inject(MdViewService)

  linkFromConfig$ = new BehaviorSubject(null)
  _selectedChoice = null
  _styleFromConfig = null

  linkMap: Map<string, DatasetOnlineResource> = new Map()
  @Input() set datavizConfig(value: {
    view?: string
    styleTMSIndex?: number
    source?: DatasetOnlineResource
  }) {
    if (value && value.view === 'map') {
      if (value.styleTMSIndex) {
        this._styleFromConfig = value.styleTMSIndex
      }
      if (value.source) {
        this.linkFromConfig$.next(value.source)
      }
    }
  }
  @Input() displaySource = true
  @ViewChild('mapContainer') mapContainer: MapContainerComponent

  getDatavizConfig(): DatavizConfigModel {
    return {
      view: 'map',
      source: this.selectedSourceLink(),
      styleTMSIndex: this.selectedStyleId$.value,
    }
  }

  hidePreview = false
  selection: Feature
  showLegend = true
  legendExists = false
  loading = false
  error = null

  selectLinkToDisplay(id: string) {
    this.selectedLinkId$.next(id)
  }

  selectStyleToDisplay(i: number) {
    this.selectedStyleId$.next(i)
  }

  toggleLegend() {
    this.showLegend = !this.showLegend
  }
  onLegendStatusChange(v: boolean) {
    this.legendExists = v
  }

  compatibleMapLinks$ = combineLatest([
    this.mdViewFacade.mapApiLinks$,
    this.mdViewFacade.geoDataLinksWithGeometry$,
  ]).pipe(
    map(([mapApiLinks, geoDataLinksWithGeometry]) => [
      ...mapApiLinks,
      ...geoDataLinksWithGeometry,
    ]),
    shareReplay(1)
  )

  dropdownChoices$ = this.compatibleMapLinks$.pipe(
    map((links) => {
      this.linkMap.clear()
      links.forEach((link: DatasetOnlineResource) =>
        this.linkMap.set(getLinkId(link), link)
      )
      return links.length
        ? links.map((link) => ({
          label: getLinkLabel(link),
          value: getLinkId(link),
        }))
        : [{ label: 'map.dropdown.placeholder', value: '' }]
    })
  )

  selectedLinkId$ = new BehaviorSubject(null)
  selectedStyleId$ = new BehaviorSubject(null)

  selectedSourceLink$ = combineLatest([
    this.compatibleMapLinks$,
    this.linkFromConfig$,
    this.selectedLinkId$.pipe(distinctUntilChanged()),
  ]).pipe(
    tap(() => {
      this.error = null
    }),
    map(([compatibleLinks, configLink, id]) => {
      if (
        configLink &&
        !id &&
        compatibleLinks.some(
          (link) => getLinkId(link) === getLinkId(configLink)
        )
      ) {
        this._selectedChoice = getLinkId(configLink)
        return configLink
      } else if (id) {
        this._selectedChoice = id
        return this.linkMap.get(id)
      } else {
        return compatibleLinks[0]
      }
    }),
    shareReplay(1)
  )
  private selectedSourceLink = toSignal(this.selectedSourceLink$)

  isWmsStyleMode$ = this.selectedSourceLink$.pipe(
    map(
      (src) => src?.type === 'service' && src?.accessServiceProtocol === 'wms'
    ),
    distinctUntilChanged(),
    shareReplay(1)
  )

  styleLinks$ = this.selectedSourceLink$.pipe(
    switchMap((src) => {
      if (
        src &&
        src.type === 'service' &&
        src.accessServiceProtocol === 'tms'
      ) {
        return from(
          // WARNING: when using "getGeodataLinksFromTms", make sure to add error handling to prevent the rest of the logic from failing
          // this may happen when TMS endpoint is in error
          this.dataService.getGeodataLinksFromTms(
            src as DatasetServiceDistribution,
            false
          )
        ).pipe(
          // We need to check for maplibre-style links because when a TMS service has no styles,
          // getGeodataLinksFromTms returns the original TMS link, which isn't a maplibre-style link
          map(
            (links) =>
              links?.filter(
                (link) =>
                  link.type === 'service' &&
                  link.accessServiceProtocol === 'maplibre-style'
              ) || []
          ),
          catchError((error) => {
            this.handleError(error)
            return of(src)
          })
        )
      }
      if (
        src &&
        src.type === 'service' &&
        src.accessServiceProtocol === 'wms'
      ) {
        return from(new WmsEndpoint(src.url.toString()).isReady()).pipe(
          map((endpoint) => {
            const layer = endpoint.getLayerByName(src.name)
            return layer?.styles || []
          }),
          catchError((error) => {
            this.handleError(error)
            return of([])
          })
        )
      }
      return of([])
    }),
    tap((styles) => {
      if (this._styleFromConfig && this._styleFromConfig <= styles.length) {
        this.selectedStyleId$.next(this._styleFromConfig)
      } else {
        this.selectedStyleId$.next(0)
      }
    }),
    shareReplay(1)
  )

  styleDropdownChoices$ = combineLatest([
    this.styleLinks$,
    this.isWmsStyleMode$,
  ]).pipe(
    map(([links, isWmsStyleMode]) =>
      links.length
        ? links.map((link, index) => ({
          label: isWmsStyleMode
            ? (link as LayerStyle).title || (link as LayerStyle).name
            : getLinkLabel(link as DatasetOnlineResource),
          value: index,
        }))
        : [
          {
            label: this.translateService.instant('map.style.default'),
            value: 0,
          },
        ]
    )
  )

  selectedWmsStyleName$ = combineLatest([
    this.styleLinks$,
    this.isWmsStyleMode$,
    this.selectedStyleId$.pipe(distinctUntilChanged()),
  ]).pipe(
    map(([styles, isWmsStyleMode, styleIdx]) =>
      isWmsStyleMode && Array.isArray(styles)
        ? (styles[styleIdx] as LayerStyle)?.name
        : undefined
    )
  )

  selectedLink$ = combineLatest([
    this.selectedSourceLink$,
    this.styleLinks$,
    this.selectedStyleId$.pipe(distinctUntilChanged()),
    this.isWmsStyleMode$,
  ]).pipe(
    map(([src, styles, styleIdx, isWmsStyleMode]) =>
      !isWmsStyleMode && styles.length ? styles[styleIdx] : src
    ),
    shareReplay(1)
  )

  wmsMimeType$ = this.selectedSourceLink$.pipe(
    switchMap((link) => {
      if (link?.type === 'service' && link?.accessServiceProtocol === 'wms') {
        return from(
          new WmsEndpoint(link.url.toString())
            .isReady()
            .then((endpoint) => {
              return endpoint.describeLayer(link.name).then((description) => {
                if (description) {
                  return description.owsType === 'wfs'
                    ? 'image/png'
                    : 'image/jpeg'
                }
                const layer = endpoint.getLayerByName(link.name)
                return layer?.opaque ? 'image/jpeg' : 'image/png'
              })
            })
            .catch(() => 'image/png')
        )
      }
      return of('')
    }),
    shareReplay(1)
  )

  private checkedLink$ = this.mdViewService.checkMaxFeatureCount$(
    this.selectedLink$
  )

  currentLayers$ = combineLatest([
    this.checkedLink$,
    this.selectedWmsStyleName$,
    this.wmsMimeType$,
  ]).pipe(
    switchMap(([checked, wmsStyleName, wmsMimeType]) => {
      if (!checked) {
        this.hidePreview = false
        this.loading = true
        return EMPTY
      }
      const { link, exceedsLimit } = checked
      if (!link) {
        this.loading = false
        return of([])
      }
      if (exceedsLimit) {
        this.hidePreview = true
        this.loading = false
        return of([])
      }
      this.hidePreview = false
      this.loading = true
      if (link.accessRestricted) {
        this.handleError('dataset.error.restrictedAccess')
        return of([])
      }
      return this.getLayerFromLink(link).pipe(
        map((layer) =>
          layer.type === 'wms'
            ? {
              ...layer,
              ...(wmsStyleName && { style: wmsStyleName }),
              ...(wmsMimeType && { format: wmsMimeType }),
            }
            : layer
        ),
        map((layer) => [layer]),
        catchError((e) => {
          this.handleError(e)
          return of([])
        }),
        finalize(() => (this.loading = false))
      )
    })
  )

  private readonly dataMapContext$ = this.currentLayers$.pipe(
    switchMap((layers) =>
      from(createViewFromLayer(layers[0])).pipe(
        catchError(() => of(null)), // could not zoom on the layer: use the record extent
        map((view) => ({
          layers,
          view,
        })),
        tap(() => {
          this.resetSelection()
        })
      )
    ),
    startWith({
      layers: [],
      view: null,
    }),
    withLatestFrom(this.mdViewFacade.metadata$),
    map(([context, metadata]) => {
      // overlay the record's declared spatial extent on top of the data layers
      const extentLayer = this.mapUtils.getRecordExtentLayer(metadata)
      const layers = extentLayer
        ? [...context.layers, extentLayer]
        : context.layers
      // the view (initial zoom) is derived from the data layer or, as a
      // fallback, from the record extent — independently from the overlay above
      if (context.view) return { ...context, layers }
      const extent = this.mapUtils.getRecordExtent(metadata)
      const view = extent ? { extent } : null
      return {
        ...context,
        layers,
        view,
      }
    })
  )

  private readonly stacCollectionExtentLayer$ =
    this.mdViewFacade.stacLinks$.pipe(
      map((links) => links[0]?.url.href),
      distinctUntilChanged(),
      switchMap((url) => {
        if (!url) return of(null)

        // Follow the items endpoint's parent link to the collection extent.
        return from(
          this.dataService.getItemsFromStacApi(url, { limit: 1 })
        ).pipe(
          switchMap((document) => {
            const parentUrl = this.dataService.getStacParentUrl(url, document)
            return parentUrl
              ? this.dataService.getStacCollectionExtent(parentUrl)
              : of(null)
          }),
          map((bbox) =>
            bbox ? this.mapUtils.getStacCollectionExtentLayer(bbox) : null
          ),
          catchError(() => of(null)),
          startWith(null)
        )
      }),
      startWith(null)
    )

  readonly mapContext$: Observable<MapContext> = combineLatest([
    this.dataMapContext$,
    this.stacCollectionExtentLayer$,
  ]).pipe(
    map(([context, layer]) =>
      layer ? { ...context, layers: [...context.layers, layer] } : context
    ),
    distinctUntilChanged(),
    takeUntilDestroyed(),
    shareReplay(1)
  )

  async ngAfterViewInit() {
    const map = await this.mapContainer.openlayersMap
    prioritizePageScroll(map.getInteractions())
  }

  onMapFeatureSelect(features: Feature[]): void {
    this.resetSelection()
    this.selection = features?.length > 0 && features[0]
    if (this.selection) {
      // FIXME: restore styling of selected feature
      // this.selection.setStyle(this.selectionStyle)
    }
    this.changeRef.detectChanges()
  }

  onSourceLoadError(error: SourceLoadErrorEvent) {
    if (error.httpStatus === 403 || error.httpStatus === 401) {
      this.error = this.translateService.instant(`dataset.error.forbidden`)
    } else {
      this.error = this.translateService.instant(`dataset.error.http`, {
        info: error.httpStatus,
      })
    }
  }

  resetSelection(): void {
    if (this.selection) {
      // FIXME: restore styling of selected feature
      // this.selection.setStyle(null)
    }
    this.selection = null
  }

  getLayerFromLink(link: DatasetOnlineResource): Observable<MapContextLayer> {
    if (link.type === 'service' && link.accessServiceProtocol === 'wms') {
      return of({
        url: link.url.toString(),
        type: 'wms',
        name: link.name,
      } as MapContextLayerWms)
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'tms'
    ) {
      // FIXME: here we're assuming that the TMS serves vector tiles only; should be checked with ogc-client first
      return of({
        url: link.url
          .toString()
          .replace(/\/?$/, `/${link.name}/{z}/{x}/{y}.pbf`),
        type: 'xyz',
        tileFormat: 'application/vnd.mapbox-vector-tile',
        name: link.name,
      })
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'maplibre-style'
    ) {
      return of({
        type: 'maplibre-style',
        name: link.name,
        styleUrl: link.url.toString(),
      })
    } else if (
      link.type === 'service' &&
      link.accessServiceProtocol === 'wmts'
    ) {
      return of({
        url: link.url.toString(),
        type: 'wmts',
        name: link.name,
      })
    } else if (
      (link.type === 'service' &&
        (link.accessServiceProtocol === 'wfs' ||
          link.accessServiceProtocol === 'esriRest' ||
          link.accessServiceProtocol === 'ogcFeatures')) ||
      link.type === 'download'
    ) {
      const cacheActive = true // TODO implement whether should be true or false
      return this.dataService.readAsGeoJson(link, cacheActive).pipe(
        map((data) => ({
          type: 'geojson',
          data,
        }))
      )
    }
    return throwError(() => 'protocol not supported')
  }
  handleError(error: FetchError | Error | string) {
    if (error instanceof FetchError) {
      this.error = this.translateService.instant(
        `dataset.error.${error.type}`,
        {
          info: error.info,
        }
      )
      console.warn(error.message)
    } else if (error instanceof Error) {
      this.error = this.translateService.instant(error.message)
      console.warn(error.stack || error)
    } else {
      this.error = this.translateService.instant(error)
      console.warn(error)
    }
    this.loading = false
    this.changeRef.detectChanges()
  }
}
