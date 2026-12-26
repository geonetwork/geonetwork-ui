import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { provideIcons } from '@ng-icons/core'
import { CommonModule } from '@angular/common'
import { iconoirNavArrowLeft, iconoirNavArrowRight } from '@ng-icons/iconoir'

@Component({
  selector: 'gn-ui-pagination-dots',
  templateUrl: './pagination-dots.component.html',
  styleUrls: ['./pagination-dots.component.css'],
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    provideIcons({
      iconoirNavArrowRight,
      iconoirNavArrowLeft,
    }),
  ],
})
export class PaginationDotsComponent {
  /** 1-based */
  @Input({ required: true }) currentPage: number
  @Input({ required: true }) pagesCount: number
  @Input() containerClass = ''
  /** the page to show (1-based) */
  @Output() pageChange = new EventEmitter<number>()

  // 1-based
  get steps() {
    return Array.from({ length: this.pagesCount }, (_, i) => i + 1)
  }
}
