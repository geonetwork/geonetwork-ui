import { CommonModule } from '@angular/common'
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
  OnInit,
  inject,
  viewChild,
} from '@angular/core'
import { MatTabsModule } from '@angular/material/tabs'
import { DatavizConfigModel } from '@geonetwork-ui/common/domain/model/dataviz/dataviz-configuration.model'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { DataService } from '@geonetwork-ui/feature/dataviz'
import { StacViewComponent } from '@geonetwork-ui/feature/record'
import {
  DataViewComponent,
  DataViewShareComponent,
  MapViewComponent,
  MdViewFacade,
} from '@geonetwork-ui/feature/record'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { LoadingMaskComponent } from '@geonetwork-ui/ui/widgets'
import { getIsMobile } from '@geonetwork-ui/util/shared'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  map,
  of,
  startWith,
  Subscription,
  switchMap,
} from 'rxjs'

marker('record.metadata.preview.config.idle')
marker('record.metadata.preview.config.saving')
marker('record.metadata.preview.config.saved')
marker('record.metadata.preview.config.error')

type TabName = 'none' | 'map' | 'table' | 'chart' | 'stac'

@Component({
  selector: 'datahub-record-data-preview',
  templateUrl: './record-data-preview.component.html',
  styleUrls: ['./record-data-preview.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    MatTabsModule,
    TranslateDirective,
    DataViewShareComponent,
    DataViewComponent,
    MapViewComponent,
    StacViewComponent,
    ButtonComponent,
    LoadingMaskComponent,
    TranslatePipe,
  ],
})
export class RecordDataPreviewComponent implements OnInit, OnDestroy {
  metadataViewFacade = inject(MdViewFacade)
  private dataService = inject(DataService)
  private platformServiceInterface = inject(PlatformServiceInterface)
  private cdr = inject(ChangeDetectorRef)

  mapView = viewChild<MapViewComponent>('mapView')
  tableView = viewChild<DataViewComponent>('tableView')
  chartView = viewChild<DataViewComponent>('chartView')

  @Input()
  set recordUuid(value: string | null) {
    if (value !== this.recordUuid$.value) this.userSelectedView = null
    this.recordUuid$.next(value)
  }
  get recordUuid(): string | null {
    return this.recordUuid$.value
  }
  private recordUuid$ = new BehaviorSubject<string | null>(null)

  hasConfig = false
  savingStatus: 'idle' | 'saving' | 'saved' | 'error' = 'idle'
  views = ['map', 'table', 'chart', 'stac']
  datavizConfig: DatavizConfigModel | null = null

  private readonly TAB_INDICES = {
    none: 0,
    map: 1,
    table: 2,
    chart: 3,
    stac: 4,
  } as const

  private readonly VIEW_PRIORITY = ['map', 'table', 'stac'] as const

  subscription: Subscription
  selectedView$ = new BehaviorSubject<string | null>(null)
  selectedIndex$ = new BehaviorSubject(0)
  private userSelectedView: string | null = null

  private mapAvailable$ = combineLatest([
    this.metadataViewFacade.mapApiLinks$,
    this.metadataViewFacade.geoDataLinksWithGeometry$,
  ]).pipe(
    map(
      ([mapApiLinks, geoDataLinksWithGeometry]) =>
        mapApiLinks?.length > 0 || geoDataLinksWithGeometry?.length > 0
    )
  )

  displayMap$ = this.mapAvailable$.pipe(startWith(false))

  displayData$ = combineLatest([
    this.metadataViewFacade.dataLinks$,
    this.metadataViewFacade.geoDataLinks$,
  ]).pipe(
    map(
      ([dataLinks, geoDataLinks]) =>
        dataLinks?.length > 0 || geoDataLinks?.length > 0
    )
  )

  displayStac$ = this.metadataViewFacade.stacLinks$.pipe(
    map((stacLinks) => stacLinks?.length > 0)
  )

  isMobile$ = getIsMobile()

  config$ = this.recordUuid$.pipe(
    switchMap((uuid) => {
      if (!uuid) return of(null)
      return this.platformServiceInterface.getRecordAttachments(uuid)
    }),
    map((attachments) => {
      return attachments?.find((att) => att.fileName === 'datavizConfig.json')
    }),
    switchMap((configAttachment) => {
      return configAttachment
        ? this.platformServiceInterface.getFileContent(configAttachment.url)
        : of(null)
    }),
    map((config) => {
      return config?.source && typeof config.source.url === 'string'
        ? ({
            ...config,
            source: {
              ...config.source,
              url: new URL(config.source.url as string),
            },
          } as DatavizConfigModel)
        : (config as DatavizConfigModel)
    }),
    catchError(() => of(null))
  )

  displayDatavizConfig$ = combineLatest([
    this.platformServiceInterface.getMe(),
    this.metadataViewFacade.metadata$,
  ]).pipe(
    map(([userInfo, metadata]) => {
      const isAdmin =
        userInfo?.profile === 'Administrator' ||
        userInfo?.username ===
          (metadata?.extras?.ownerInfo as string).split('|')[0]
      const isPublished = metadata?.extras?.isPublishedToAll
      return isAdmin && isPublished
    })
  )

  ngOnInit() {
    this.subscription = combineLatest([
      this.mapAvailable$,
      this.displayData$,
      this.displayStac$,
      this.config$,
      this.isMobile$,
    ])
      .pipe(
        map(([displayMap, displayData, displayStac, config, isMobile]) => {
          const availableViews = this.getAvailableViews(
            displayMap,
            displayData,
            displayStac,
            isMobile
          )
          const selectedView = this.determineView(config, availableViews)
          return { selectedView, config }
        })
      )
      .subscribe(({ selectedView, config }) => {
        this.applyViewConfiguration(selectedView, config)
      })
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
  }

  private getAvailableViews(
    displayMap: boolean,
    displayData: boolean,
    displayStac: boolean,
    isMobile: boolean
  ): Set<string> {
    const views = new Set<string>()
    if (displayMap) views.add('map')
    if (displayData) {
      views.add('table')
      if (!isMobile) views.add('chart')
    }
    if (displayStac) views.add('stac')
    return views
  }

  private determineView(
    config: DatavizConfigModel | null,
    availableViews: Set<string>
  ): string | null {
    if (availableViews.has(this.userSelectedView as string)) {
      return this.userSelectedView
    } else if (config && availableViews.has(config.view)) {
      return config.view
    } else {
      return this.getDefaultView(availableViews)
    }
  }

  private getDefaultView(availableViews: Set<string>): string | null {
    for (const view of this.VIEW_PRIORITY) {
      if (availableViews.has(view)) {
        return view
      }
    }
    return null
  }

  private applyViewConfiguration(
    view: string | null,
    config: DatavizConfigModel | null
  ): void {
    const tabIndex = this.TAB_INDICES[(view ?? 'none') as TabName]

    this.selectedView$.next(view)
    this.selectedIndex$.next(tabIndex)

    this.datavizConfig = config
  }

  saveDatavizConfig() {
    this.savingStatus = 'saving'
    const view = this.selectedView$.value
    const config = (() => {
      switch (view) {
        case 'map':
          return this.mapView()!.getDatavizConfig()
        case 'table':
          return this.tableView()!.getDatavizConfig()
        case 'chart':
          return this.chartView()!.getDatavizConfig()
        default:
          return { view, source: null }
      }
    })()
    const fileConfig = this.dataService.writeConfigAsJSON(
      config as DatavizConfigModel
    )
    this.platformServiceInterface
      .attachFileToRecord(this.recordUuid as string, fileConfig, true)
      .subscribe({
        next: () => {
          this.savingStatus = 'saved'
          this.cdr.detectChanges()
          setTimeout(() => {
            this.savingStatus = 'idle'
            this.cdr.detectChanges()
          }, 2000)
        },
        error: () => {
          this.savingStatus = 'error'
          this.cdr.detectChanges()
          setTimeout(() => {
            this.savingStatus = 'idle'
            this.cdr.detectChanges()
          }, 3000)
        },
      })
  }

  onTabIndexChange(index: number): void {
    if (index === this.selectedIndex$.value) return
    const view = this.views[index - 1] ?? 'chart'
    this.userSelectedView = view
    this.selectedIndex$.next(index)
    this.selectedView$.next(view)
  }
}
