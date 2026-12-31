import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  output,
} from '@angular/core'
import { StacItem } from '@camptocamp/ogc-client'
import { DateService } from '@geonetwork-ui/util/shared'

@Component({
  selector: 'gn-ui-stac-items-result-grid',
  standalone: true,
  imports: [],
  templateUrl: './stac-items-result-grid.component.html',
  styleUrl: './stac-items-result-grid.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StacItemsResultGridComponent {
  private readonly dateService = inject(DateService)

  @Input() items: (StacItem & { stacItemUrl?: string | null })[] = []
  readonly itemHover = output<StacItem | null>()

  protected formatItemDate(datetime: string | null): string {
    if (!datetime) return ''

    return this.dateService.formatDate(datetime, {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }
}
