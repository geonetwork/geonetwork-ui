import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnInit,
  ViewEncapsulation,
} from '@angular/core'
import { SearchService } from '@geonetwork-ui/feature/search'
import { BaseComponent, DefaultProviders } from '../base.component'
import { LinkUsage } from '@geonetwork-ui/util/shared'
import { DatasetOnlineResource } from '@geonetwork-ui/common/domain/model/record'
import { InputChartType } from '@geonetwork-ui/common/domain/model/dataviz/dataviz-configuration.model'
import { FieldAggregation } from '@geonetwork-ui/data-fetcher'

@Component({
  selector: 'wc-gn-dataset-view-chart',
  templateUrl: './gn-dataset-view-chart.component.html',
  styleUrls: ['./gn-dataset-view-chart.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
  providers: [DefaultProviders, SearchService],
  standalone: false,
})
export class GnDatasetViewChartComponent
  extends BaseComponent
  implements OnInit
{
  private changeDetector = inject(ChangeDetectorRef)

  @Input() datasetId!: string
  @Input() aggregation: FieldAggregation[0]
  @Input() xProperty: string
  @Input() yProperty: string
  @Input() chartType: InputChartType
  link: DatasetOnlineResource | null

  async init() {
    super.init()
    this.link = await this.getRecordLink(this.datasetId, [
      LinkUsage.DATA,
      LinkUsage.GEODATA,
    ])
    this.changeDetector.detectChanges()
  }
}
