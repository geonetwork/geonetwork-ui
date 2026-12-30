import {
  ChangeDetectionStrategy,
  Component,
  Input,
  output,
} from '@angular/core'
import { StacItem } from '@camptocamp/ogc-client'

@Component({
  selector: 'gn-ui-stac-items-result-grid',
  standalone: true,
  imports: [],
  templateUrl: './stac-items-result-grid.component.html',
  styleUrl: './stac-items-result-grid.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StacItemsResultGridComponent {
  @Input() items: (StacItem & { stacItemUrl?: string | null })[] = []
  readonly itemHover = output<StacItem | null>()
}
