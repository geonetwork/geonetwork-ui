import {
  ChangeDetectionStrategy,
  Component,
  Input,
  inject,
} from '@angular/core'
import {
  getLinkId,
  getLinkLabel,
  getLinkPriority,
} from '@geonetwork-ui/util/shared'
import { toSignal } from '@angular/core/rxjs-interop'
import { BehaviorSubject, combineLatest } from 'rxjs'
import { filter, map, shareReplay, tap } from 'rxjs/operators'
import { MdViewFacade } from '../state'
import {
  DatavizChartConfigModel,
  DatavizConfigModel,
} from '@geonetwork-ui/common/domain/model/dataviz/dataviz-configuration.model'
import { DatasetOnlineResource } from '@geonetwork-ui/common/domain/model/record'
import { DropdownSelectorComponent } from '@geonetwork-ui/ui/inputs'
import {
  ChartViewComponent,
  TableViewComponent,
} from '@geonetwork-ui/feature/dataviz'
import { CommonModule } from '@angular/common'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import {
  LoadingMaskComponent,
  PopupAlertComponent,
} from '@geonetwork-ui/ui/widgets'
import { MdViewService } from '../service/mdview.service'

@Component({
  selector: 'gn-ui-data-view',
  templateUrl: './data-view.component.html',
  styleUrls: ['./data-view.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    DropdownSelectorComponent,
    TableViewComponent,
    TranslateDirective,
    TranslatePipe,
    ChartViewComponent,
    PopupAlertComponent,
    LoadingMaskComponent,
  ],
})
export class DataViewComponent {
  private mdViewFacade = inject(MdViewFacade)
  private mdViewService = inject(MdViewService)
  private chartConfig = toSignal(this.mdViewFacade.chartConfig$)

  @Input() mode: 'table' | 'chart'
  @Input() displaySource = true
  linkMap: Map<string, DatasetOnlineResource> = new Map()
  _chartConfig: DatavizChartConfigModel | null = null
  _selectedChoice: string | null = null
  @Input() set datavizConfig(value: {
    view?: string
    source?: DatasetOnlineResource
    chartConfig?: DatavizChartConfigModel
  }) {
    if (this.mode === value?.view && value.source) {
      this._chartConfig = value.chartConfig as DatavizChartConfigModel
      this._selectedChoice = getLinkId(value.source)
      this.selectedLink$.next(value.source)
    }
  }

  getDatavizConfig(): DatavizConfigModel {
    return {
      view: this.mode,
      source: this.selectedLink$.value as DatasetOnlineResource,
      chartConfig: (this.mode === 'chart'
        ? this.chartConfig()
        : null) as DatavizChartConfigModel,
    }
  }

  cacheActive$ = this.mdViewFacade.isHighUpdateFrequency$.pipe(
    map((highF) => !highF)
  )
  compatibleDataLinks$ = combineLatest([
    this.mdViewFacade.dataLinks$,
    this.mdViewFacade.geoDataLinks$,
  ]).pipe(
    map(([dataLinks, geoDataLinks]) => {
      const a = [...dataLinks, ...geoDataLinks] as DatasetOnlineResource[]
      a.sort((a, b) => getLinkPriority(b) - getLinkPriority(a))
      return a
    })
  )
  dropdownChoices$ = this.compatibleDataLinks$.pipe(
    tap((links) => {
      this.linkMap.clear()
      links.forEach((link: DatasetOnlineResource) =>
        this.linkMap.set(getLinkId(link), link)
      )
      if (!links.some((l) => l.url === this.selectedLink$.value?.url)) {
        this.selectLink(getLinkId(links[0]))
      }
    }),
    map((links) =>
      links.map((link: DatasetOnlineResource) => ({
        label: getLinkLabel(link),
        value: getLinkId(link),
      }))
    )
  )
  selectedLink$ = new BehaviorSubject<DatasetOnlineResource | null>(null)

  private checkedLink$ = this.mdViewService
    .checkMaxFeatureCount$(this.selectedLink$)
    .pipe(shareReplay({ bufferSize: 1, refCount: true }))

  countingFeatures$ = this.checkedLink$.pipe(map((checked) => checked === null))

  hidePreview$ = this.checkedLink$.pipe(
    map((checked) => this.mode === 'chart' && !!checked?.exceedsLimit)
  )

  chartLink$ = this.checkedLink$.pipe(
    filter((checked) => checked !== null),
    map(({ link, exceedsLimit }) => (exceedsLimit ? null : link))
  )

  setChartConfig(event: DatavizChartConfigModel) {
    this.mdViewFacade.setChartConfig(event)
  }

  selectLink(linkId: string) {
    this.selectedLink$.next(this.linkMap.get(linkId) as DatasetOnlineResource)
  }
}
