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
import { BehaviorSubject, combineLatest } from 'rxjs'
import { map, take, tap } from 'rxjs/operators'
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
import { PopupAlertComponent } from '@geonetwork-ui/ui/widgets'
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
  ],
})
export class DataViewComponent {
  private mdViewFacade = inject(MdViewFacade)
  private mdViewService = inject(MdViewService)

  @Input() mode: 'table' | 'chart'
  @Input() displaySource = true
  linkMap: Map<string, DatasetOnlineResource> = new Map()
  _chartConfig = null
  _selectedChoice = null
  @Input() set datavizConfig(value: {
    view?: string
    source?: DatasetOnlineResource
    chartConfig?: DatavizChartConfigModel
  }) {
    if (this.mode === value?.view && value.source) {
      this._chartConfig = value.chartConfig
      this._selectedChoice = getLinkId(value.source)
      this.selectedLink$.next(value.source)
    }
  }

  getDatavizConfig(): DatavizConfigModel {
    let chartConfig: DatavizChartConfigModel
    this.mdViewFacade.chartConfig$.pipe(take(1)).subscribe((config) => {
      chartConfig = config
    })
    return {
      view: this.mode,
      source: this.selectedLink$.value,
      chartConfig: this.mode === 'chart' ? chartConfig : null,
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
      const a = [...dataLinks, ...geoDataLinks]
      a.sort((a, b) => getLinkPriority(b) - getLinkPriority(a))
      return a
    })
  )
  dropdownChoices$ = this.compatibleDataLinks$.pipe(
    tap((links: DatasetOnlineResource[]) => {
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
  selectedLink$ = new BehaviorSubject<DatasetOnlineResource>(null)

  hidePreview$ = this.mdViewService
    .exceedsMaxFeatureCount$(this.selectedLink$)
    .pipe(map((excludeWfs) => this.mode === 'chart' && excludeWfs))

  setChartConfig(event: DatavizChartConfigModel) {
    this.mdViewFacade.setChartConfig(event)
  }

  selectLink(linkId: string) {
    this.selectedLink$.next(this.linkMap.get(linkId))
  }
}
