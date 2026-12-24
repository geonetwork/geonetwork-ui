import { ComponentFixture, TestBed } from '@angular/core/testing'
import { BlockListComponent } from './block-list.component'
import { ChangeDetectionStrategy, Component, Input } from '@angular/core'
import { By } from '@angular/platform-browser'
import { provideI18n } from '@geonetwork-ui/util/i18n'

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<gn-ui-block-list>
    @for (block of blocks; track block) {
      <div class="block" #block style="width: 50px; height: 20px"></div>
    }
  </gn-ui-block-list>`,
  standalone: false,
})
class BlockListWrapperComponent {
  @Input() blocks = Array.from({ length: 24 }, (_, i) => i + 1)
}

describe('BlockListComponent', () => {
  let component: BlockListComponent
  let fixture: ComponentFixture<BlockListWrapperComponent>
  let blockEls: HTMLElement[]

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
      declarations: [BlockListWrapperComponent],
      imports: [BlockListComponent],
    }).compileComponents()
    fixture = TestBed.createComponent(BlockListWrapperComponent)
    component = fixture.debugElement.query(
      By.directive(BlockListComponent)
    ).componentInstance
    fixture.detectChanges()
    blockEls = fixture.debugElement
      .queryAll(By.css('.block'))
      .map((el) => el.nativeElement)
  })
  function initializeBlocks(length: number) {
    fixture.componentInstance.blocks = Array.from({ length }, (_, i) => i + 1)
    fixture.detectChanges()
  }

  function getVisibleBlocks(count: number) {
    return blockEls.slice(0, count).map((el) => el.style.display !== 'none')
  }

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('exposes the blocks as a list', () => {
    const list: HTMLElement =
      fixture.nativeElement.querySelector('[role="list"]')
    expect(list.querySelectorAll(':scope > [role="listitem"]').length).toBe(24)
  })

  describe('pages computation', () => {
    interface PaginationTestCase {
      elements: number
      pageSize: number
      pages: number
    }

    const paginationCases: PaginationTestCase[] = [
      { elements: 1, pageSize: 3, pages: 1 },
      { elements: 3, pageSize: 3, pages: 1 },
      { elements: 4, pageSize: 4, pages: 1 },
      { elements: 12, pageSize: 4, pages: 3 },
      { elements: 13, pageSize: 6, pages: 3 },
      { elements: 18, pageSize: 6, pages: 3 },
      { elements: 19, pageSize: 8, pages: 3 },
      { elements: 24, pageSize: 8, pages: 3 },
      { elements: 80, pageSize: 8, pages: 10 },
    ]

    describe('pagination behavior', () => {
      paginationCases.forEach(({ elements, pageSize, pages }) => {
        it(`with ${elements} elements: shows ${pages} pages of ${pageSize} elements`, () => {
          initializeBlocks(elements)
          expect(component.pageSize).toBe(pageSize)
          expect(component.pagesCount).toBe(pages)
        })
      })
    })

    describe('previousPage', () => {
      beforeEach(() => {
        component.pageSize = 2
        component.goToPage(2)
        component.goToPrevPage()
      })
      it('changes to previous page', () => {
        expect(component['currentPage']).toEqual(1)
      })
    })

    describe('nextPage', () => {
      beforeEach(() => {
        component.pageSize = 2
        component.goToPage(1)
        component.goToNextPage()
      })
      it('changes to next page', () => {
        expect(component['currentPage']).toEqual(2)
      })
    })

    describe('isFirstPage', () => {
      it('returns true if the current page is the first one', () => {
        expect(component.isFirstPage).toBe(true)
      })
      it('returns false if the current page is not the first one', () => {
        component.goToPage(2)
        expect(component.isFirstPage).toBe(false)
      })
    })

    describe('isLastPage', () => {
      it('returns true if the current page is the last one', () => {
        component.goToPage(component.pagesCount)
        expect(component.isLastPage).toBe(true)
      })
      it('returns false if the current page is not the last one', () => {
        component.goToPage(2)
        expect(component.isLastPage).toBe(false)
      })
    })
  })
})

@Component({
  imports: [BlockListComponent],
  template: `<gn-ui-block-list
    [items]="items"
    (listChanges)="changesCount = changesCount + 1"
  >
    <ng-template #blockTemplate let-item let-size="size">
      <div class="block" [attr.data-size]="size">{{ item }}</div>
    </ng-template>
  </gn-ui-block-list>`,
})
class BlockListWithItemsComponent {
  @Input() items: number[]
  changesCount = 0
}

describe('BlockListComponent with items', () => {
  let component: BlockListComponent
  let fixture: ComponentFixture<BlockListWithItemsComponent>

  const range = (length: number) => Array.from({ length }, (_, i) => i + 1)
  const setItems = (items: number[]) => {
    fixture.componentRef.setInput('items', items)
    fixture.detectChanges()
  }
  const getBlocks = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('.block'))
  const getTexts = () => getBlocks().map((el) => Number(el.textContent))

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideI18n()] })
    fixture = TestBed.createComponent(BlockListWithItemsComponent)
    setItems(range(10))
    component = fixture.debugElement.query(
      By.directive(BlockListComponent)
    ).componentInstance
  })

  it('only renders the blocks of the current page', () => {
    expect(component.pagesCount).toBe(3)
    expect(getTexts()).toEqual([1, 2, 3, 4])
    component.goToNextPage()
    expect(getTexts()).toEqual([5, 6, 7, 8])
    component.goToNextPage()
    expect(getTexts()).toEqual([9, 10])
    expect(component.isLastPage).toBe(true)
  })

  it('exposes the blocks of the current page as a list', () => {
    const list: HTMLElement =
      fixture.nativeElement.querySelector('[role="list"]')
    const items = list.querySelectorAll(':scope > [role="listitem"]')
    expect(Array.from(items).map((el) => Number(el.textContent))).toEqual([
      1, 2, 3, 4,
    ])
  })

  it('hands the size of the blocks to the template', () => {
    expect(getBlocks()[0].dataset.size).toBe('M')
    setItems(range(3))
    expect(getBlocks()[0].dataset.size).toBe('L')
    setItems(range(20))
    expect(getBlocks()[0].dataset.size).toBe('XS')
  })

  it('emits listChanges initially and whenever the items change', () => {
    expect(fixture.componentInstance.changesCount).toBe(1)
    setItems(range(5))
    expect(fixture.componentInstance.changesCount).toBe(2)
  })

  it('goes back to the first page when the items change', () => {
    component.goToPage(2)
    setItems(range(9))
    expect(component.currentPage).toBe(1)
    expect(getTexts()).toEqual([1, 2, 3, 4])
  })

  it('stays on the same page if a new array holds the same items', () => {
    component.goToPage(2)
    setItems(range(10))
    expect(component.currentPage).toBe(2)
    expect(getTexts()).toEqual([5, 6, 7, 8])
    expect(fixture.componentInstance.changesCount).toBe(1)
  })

  it('handles missing and empty lists', () => {
    setItems([])
    expect(getBlocks()).toEqual([])
    setItems(undefined)
    expect(getBlocks()).toEqual([])
  })
})
