import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  ViewChild,
  inject,
} from '@angular/core'
import { toSignal } from '@angular/core/rxjs-interop'
import { getLinkId, getLinkLabel } from '@geonetwork-ui/util/shared'
import { LayerStyle } from '@camptocamp/ogc-client'
import {
  BehaviorSubject,
  combineLatest,
  EMPTY,
  from,
  Observable,
  of,
  startWith,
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
import { DatasetOnlineResource } from '@geonetwork-ui/common/domain/model/record'
import {
  createViewFromLayer,
  MapContext,
  MapContextLayer,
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
import { FetchError, readDatasetError } from '@geonetwork-ui/data-fetcher'
import { DatavizConfigModel } from '@geonetwork-ui/common/domain/model'
import { MdViewService } from '../service/mdview.service'
import { MapViewSources } from './map-view-sources'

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
  private changeRef = inject(ChangeDetectorRef)
  private translateService = inject(TranslateService)
  private mdViewService = inject(MdViewService)
  private sources = new MapViewSources()

  linkFromConfig$ = new BehaviorSubject<DatasetOnlineResource | null>(null)
  _selectedChoice: string | null = null
  _styleFromConfig: number | null = null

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
      source: this.selectedSourceLink() as DatasetOnlineResource,
      styleTMSIndex: this.selectedStyleId$.value as number,
    }
  }

  hidePreview = false
  selection: Feature | null
  showLegend = true
  legendExists = false
  loading = false
  error: string | null = null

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
    map(
      ([mapApiLinks, geoDataLinksWithGeometry]) =>
        [...mapApiLinks, ...geoDataLinksWithGeometry] as DatasetOnlineResource[]
    ),
    shareReplay(1)
  )

  dropdownChoices$ = this.compatibleMapLinks$.pipe(
    map((links) => {
      this.linkMap.clear()
      links.forEach((link) => this.linkMap.set(getLinkId(link), link))
      return links.length
        ? links.map((link) => ({
            label: getLinkLabel(link),
            value: getLinkId(link),
          }))
        : [{ label: 'map.dropdown.placeholder', value: '' }]
    })
  )

  selectedLinkId$ = new BehaviorSubject<string | null>(null)
  selectedStyleId$ = new BehaviorSubject<number | null>(null)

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

  styleLinks$: Observable<(LayerStyle | DatasetOnlineResource)[]> =
    this.selectedSourceLink$.pipe(
      switchMap((link) =>
        this.sources.getStyles(link).pipe(
          catchError((error) => {
            this.handleError(error)
            return of([])
          })
        )
      ),
      tap((styles) => {
        if (this._styleFromConfig && this._styleFromConfig < styles.length) {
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
        ? (links as Array<LayerStyle | DatasetOnlineResource>).map(
            (link, index) => ({
              label: isWmsStyleMode
                ? (link as LayerStyle).title || (link as LayerStyle).name
                : getLinkLabel(link as DatasetOnlineResource),
              value: index,
            })
          )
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
        ? (styles[styleIdx as number] as LayerStyle)?.name
        : undefined
    ),
    distinctUntilChanged()
  )

  selectedLink$ = combineLatest([
    this.selectedSourceLink$,
    this.styleLinks$,
    this.selectedStyleId$.pipe(distinctUntilChanged()),
    this.isWmsStyleMode$,
  ]).pipe(
    map(([src, styles, styleIdx, isWmsStyleMode]) =>
      !isWmsStyleMode && styles.length
        ? (styles[styleIdx as number] as DatasetOnlineResource)
        : (src as DatasetOnlineResource)
    ),
    distinctUntilChanged(),
    shareReplay(1)
  )

  wmsMimeType$ = this.selectedSourceLink$.pipe(
    switchMap((link) => this.sources.getWmsImageFormat(link)),
    distinctUntilChanged(),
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

  mapContext$: Observable<MapContext> = this.currentLayers$.pipe(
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
    map(([context, metadata]) =>
      this.sources.addRecordExtent(context, metadata)
    ),
    shareReplay(1)
  )

  async ngAfterViewInit() {
    const map = await this.mapContainer.openlayersMap
    prioritizePageScroll(map.getInteractions())
  }

  onMapFeatureSelect(features: Feature[]): void {
    this.resetSelection()
    this.selection = features?.[0] ?? null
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
    return this.sources.getLayer(link)
  }

  handleError(error: FetchError | Error | string) {
    const { key, params } = readDatasetError(error)
    this.error = this.translateService.instant(key, params)
    this.loading = false
    this.changeRef.detectChanges()
  }
}
