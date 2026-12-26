import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIcon, provideIcons } from '@ng-icons/core'

import { iconoirNavArrowLeft, iconoirNavArrowRight } from '@ng-icons/iconoir'
import { TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-pagination-buttons',
  templateUrl: './pagination-buttons.component.html',
  styleUrls: ['./pagination-buttons.component.css'],
  standalone: true,
  imports: [TranslatePipe, ButtonComponent, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      iconoirNavArrowRight,
      iconoirNavArrowLeft,
    }),
  ],
})
export class PaginationButtonsComponent {
  /** 1-based */
  @Input({ required: true }) currentPage: number
  @Input({ required: true }) pagesCount: number
  /** the page to show (1-based) */
  @Output() pageChange = new EventEmitter<number>()

  get isFirstPage() {
    return this.currentPage <= 1
  }
  get isLastPage() {
    return this.currentPage >= this.pagesCount
  }

  get visiblePages(): (number | '...')[] {
    const maxVisiblePages = 5
    const halfVisible = Math.floor(maxVisiblePages / 2)
    const startPage = Math.max(this.currentPage - halfVisible, 1)
    const endPage = Math.min(this.currentPage + halfVisible, this.pagesCount)

    const allPages = new Array(this.pagesCount).fill(0).map((_, i) => i + 1) // pages are 1-based
    return allPages.reduce<(number | '...')[]>((pages, page) => {
      if (page === 1 || page === this.pagesCount) {
        // first and last page
        pages.push(page)
      } else if (page >= startPage && page <= endPage) {
        // pages around current one
        pages.push(page)
      } else if (pages[pages.length - 1] !== '...') {
        // dots between pages
        pages.push('...')
      }
      return pages
    }, [])
  }
}
