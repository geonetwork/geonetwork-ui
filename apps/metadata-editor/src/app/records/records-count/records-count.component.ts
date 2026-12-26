import {
  Component,
  EventEmitter,
  Output,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { TranslateDirective } from '@ngx-translate/core'
import { SelectionService } from '@geonetwork-ui/api/repository'
import { CommonModule } from '@angular/common'
import { SearchFacade } from '@geonetwork-ui/feature/search'

@Component({
  selector: 'md-editor-records-count',
  templateUrl: './records-count.component.html',
  styleUrls: ['./records-count.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, TranslateDirective],
})
export class RecordsCountComponent {
  private searchFacade = inject(SearchFacade)
  private selectionService = inject(SelectionService)

  @Output() recordClick = new EventEmitter<CatalogRecord>()

  records$ = this.searchFacade.results$
  recordCount$ = this.searchFacade.resultsHits$
  selectedRecords$ = this.selectionService.selectedRecordsIdentifiers$
}
