import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ContentChild,
  ContentChildren,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  QueryList,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  inject,
} from '@angular/core'
import { CommonModule } from '@angular/common'
import { Paginable } from '../paginable.interface'
import { PaginationDotsComponent } from '../pagination-dots/pagination-dots.component'

type ComponentSize = 'L' | 'M' | 'S' | 'XS'
/**
 * A paginated list of blocks. There are two ways of providing the blocks:
 * - `[items]` along with a `<ng-template #blockTemplate let-item let-size="size">`:
 *   only the blocks of the current page are rendered. Prefer this one.
 * - projected elements marked with `#block`: all of them are rendered, the ones that
 *   are not in the current page are hidden.
 */
@Component({
  selector: 'gn-ui-block-list',
  templateUrl: './block-list.component.html',
  styleUrls: ['./block-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule, PaginationDotsComponent],
})
export class BlockListComponent
  implements AfterViewInit, AfterViewChecked, OnChanges, Paginable
{
  private changeDetector = inject(ChangeDetectorRef)

  pageSize = 4
  @Input() containerClass = ''
  @Input() paginationContainerClass = 'w-full bottom-0 top-auto'
  @Input() items: unknown[]
  @ContentChild('blockTemplate') blockTemplate: TemplateRef<{
    $implicit: unknown
    size: ComponentSize
  }>
  @ContentChildren('block', { read: ElementRef }) blocks: QueryList<
    ElementRef<HTMLElement>
  >
  @ViewChild('blockContainer') blockContainer: ElementRef<HTMLElement>
  @Output() listChanges = new EventEmitter<BlockListComponent>()
  subComponentSize: ComponentSize = 'M'

  protected currentPage_ = 0
  private itemsChanged = false
  protected get pages() {
    return new Array(this.pagesCount).fill(0).map((_, i) => i)
  }

  get isFirstPage() {
    return this.currentPage_ === 0
  }
  get isLastPage() {
    return this.currentPage_ === this.pagesCount - 1
  }
  get pagesCount() {
    return this.blocksCount === undefined
      ? 1
      : Math.ceil(this.blocksCount / this.pageSize)
  }
  get currentPage() {
    return this.currentPage_ + 1
  }

  protected get blocksCount(): number | undefined {
    return this.items?.length ?? this.blocks?.length
  }
  protected get visibleItems(): unknown[] {
    const start = this.currentPage_ * this.pageSize
    return this.items?.slice(start, start + this.pageSize) ?? []
  }

  @HostListener('window:resize')
  onResize() {
    this.updateSizes()
    this.refreshBlocksVisibility()
  }

  ngOnChanges(changes: SimpleChanges) {
    if (!('items' in changes)) return
    const { previousValue, currentValue, firstChange } = changes['items']
    if (
      previousValue?.length === currentValue?.length &&
      previousValue?.every(
        (item: unknown, index: number) => item === currentValue[index]
      )
    )
      return
    this.currentPage_ = 0
    this.updateSizes()
    this.itemsChanged = !firstChange
  }

  ngAfterViewChecked() {
    if (!this.itemsChanged) return
    this.itemsChanged = false
    this.listChanges.emit(this)
  }

  ngAfterViewInit() {
    this.blocks.changes.subscribe(() => {
      this.updateSizes()
      this.refreshBlocksVisibility()
      this.goToPage(1)
      this.changeDetector.detectChanges()
      this.listChanges.emit(this)
    })
    this.updateSizes()
    this.refreshBlocksVisibility()
    this.changeDetector.detectChanges()
    this.listChanges.emit(this)
  }

  protected refreshBlocksVisibility = () => {
    this.blocks.forEach((block, index) => {
      block.nativeElement.setAttribute('role', 'listitem')
      block.nativeElement.style.display =
        index >= this.currentPage_ * this.pageSize &&
        index < (this.currentPage_ + 1) * this.pageSize
          ? ''
          : 'none'
    })
  }

  protected updateSizes() {
    this.subComponentSize = this.computeResponsiveSize()
    this.pageSize = this.computePageSize()
  }

  protected computeResponsiveSize(): ComponentSize {
    if (window.innerWidth < 768) {
      return 'XS'
    }
    return this.computeSubComponentSize()
  }

  protected computeSubComponentSize(): ComponentSize {
    if (this.blocksCount === undefined) return 'M'
    const subComponentsCount = this.blocksCount
    if (subComponentsCount <= 3) return 'L'
    if (subComponentsCount <= 12) return 'M'
    if (subComponentsCount <= 18) return 'S'
    return 'XS'
  }

  protected computePageSize(): number {
    switch (this.subComponentSize) {
      case 'L':
        return 3
      case 'S':
        return 6
      case 'XS':
        return 8
      default:
        return 4
    }
  }

  public goToPage(pageIndex: number) {
    this.currentPage_ = Math.max(
      Math.min(pageIndex - 1, this.pagesCount - 1),
      0
    )
    this.changeDetector.detectChanges()
    this.refreshBlocksVisibility()
  }

  public goToPrevPage() {
    if (this.isFirstPage) return
    this.goToPage(this.currentPage - 1)
  }

  public goToNextPage() {
    if (this.isLastPage) return
    this.goToPage(this.currentPage + 1)
  }
}
