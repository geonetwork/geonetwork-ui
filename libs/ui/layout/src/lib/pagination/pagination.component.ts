import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons } from '@ng-icons/core'
import { FormsModule } from '@angular/forms'
import {
  matChevronLeft,
  matChevronRight,
} from '@ng-icons/material-icons/baseline'

import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'

let nextPaginationId = 0

@Component({
  selector: 'gn-ui-pagination',
  templateUrl: './pagination.component.html',
  styleUrls: ['./pagination.component.css'],
  standalone: true,
  imports: [
    TranslatePipe,
    ButtonComponent,
    NgIcon,
    FormsModule,
    TranslateDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      matChevronLeft,
      matChevronRight,
    }),
  ],
})
export class PaginationComponent {
  private readonly fieldIdPrefix = `gn-ui-pagination-${nextPaginationId++}`
  readonly pageFieldId = `${this.fieldIdPrefix}-page`

  /** 1-based */
  @Input({ required: true }) currentPage: number
  @Input({ required: true }) pagesCount: number
  @Input() hideButton = false
  /** the page to show (1-based) */
  @Output() pageChange = new EventEmitter<number>()

  get isFirstPage() {
    return this.currentPage <= 1
  }
  get isLastPage() {
    return this.currentPage >= this.pagesCount
  }

  private applyPageBounds(page: number): number {
    // make sure this works with NaN inputs as well by adding `|| 1`
    return Math.max(1, Math.min(this.pagesCount, page || 1))
  }

  setPage(newPage: number) {
    if (!Number.isInteger(newPage)) return
    this.pageChange.emit(this.applyPageBounds(newPage))
  }
}
