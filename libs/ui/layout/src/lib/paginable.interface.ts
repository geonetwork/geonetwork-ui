/**
 * This interface is used for lists which are split in pages, such as `BlockListComponent`
 * or `CarouselComponent`. The pagination components do not receive the list itself: give
 * them its state and listen to their events, e.g.:
 *
 * <gn-ui-pagination
 *   [currentPage]="list.currentPage"
 *   [pagesCount]="list.pagesCount"
 *   (pageChange)="list.goToPage($event)"
 * ></gn-ui-pagination>
 *
 * Note: pages indexes are 1-based!! so `isLastPage` means `currentPage === pagesCount`
 * and `isFirstPage` means `currentPage === 1`
 */
export interface Paginable {
  isFirstPage: boolean
  isLastPage: boolean
  pagesCount?: number
  currentPage?: number
  goToPage?(index: number): void
  goToNextPage(): void
  goToPrevPage(): void
}
