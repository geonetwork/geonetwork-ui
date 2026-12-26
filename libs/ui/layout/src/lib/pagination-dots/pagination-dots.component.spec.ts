import { ComponentFixture, TestBed } from '@angular/core/testing'
import { PaginationDotsComponent } from './pagination-dots.component'
import { By } from '@angular/platform-browser'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('PaginationDotsComponent', () => {
  let component: PaginationDotsComponent
  let fixture: ComponentFixture<PaginationDotsComponent>
  let requestedPage: number

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
      imports: [PaginationDotsComponent],
    }).compileComponents()

    fixture = TestBed.createComponent(PaginationDotsComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('currentPage', 4)
    fixture.componentRef.setInput('pagesCount', 5)
    component.pageChange.subscribe((page) => (requestedPage = page))
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('dots', () => {
    let dots: HTMLElement[]
    beforeEach(() => {
      dots = fixture.debugElement
        .queryAll(By.css('.pagination-dot'))
        .map((dot) => dot.nativeElement)
    })
    it('has 1 dot per page', () => {
      expect(dots.length).toBe(5)
    })
    it('switches to a page on click', () => {
      dots[2].click()
      expect(requestedPage).toBe(3) // page index is 1-based
    })
    it('shows selected page as active', () => {
      expect(dots[2].classList).not.toContain('bg-primary')
      expect(dots[3].classList).toContain('bg-primary')
      expect(dots[4].classList).not.toContain('bg-primary')
    })
    it('follows the current page', () => {
      fixture.componentRef.setInput('currentPage', 1)
      fixture.detectChanges()
      expect(dots[0].classList).toContain('bg-primary')
      expect(dots[3].classList).not.toContain('bg-primary')
    })
  })
})
