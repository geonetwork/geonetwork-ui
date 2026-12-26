import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { PaginationButtonsComponent } from './pagination-buttons.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('PaginationButtonsComponent', () => {
  let component: PaginationButtonsComponent
  let fixture: ComponentFixture<PaginationButtonsComponent>
  let requestedPage: number

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
      imports: [PaginationButtonsComponent],
    }).compileComponents()

    fixture = TestBed.createComponent(PaginationButtonsComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('currentPage', 2)
    fixture.componentRef.setInput('pagesCount', 5)
    component.pageChange.subscribe((page) => (requestedPage = page))
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('when using next arrow', () => {
    beforeEach(() => {
      const paginationButtons =
        fixture.nativeElement.querySelectorAll('gn-ui-button')
      paginationButtons.forEach((buttonElement) => {
        const ngIcon = buttonElement.querySelector('ng-icon')
        if (ngIcon && ngIcon.getAttribute('name') === 'iconoirNavArrowRight') {
          buttonElement.dispatchEvent(new Event('buttonClick'))
        }
      })
    })
    it('should access next page on click', () => {
      expect(requestedPage).toBe(3)
    })
  })
  describe('when using previous arrow', () => {
    beforeEach(() => {
      const paginationButtons =
        fixture.nativeElement.querySelectorAll('gn-ui-button')
      paginationButtons.forEach((buttonElement) => {
        const ngIcon = buttonElement.querySelector('ng-icon')
        if (ngIcon && ngIcon.getAttribute('name') === 'iconoirNavArrowLeft') {
          buttonElement.dispatchEvent(new Event('buttonClick'))
        }
      })
    })
    it('should access previous page on click', () => {
      expect(requestedPage).toBe(1)
    })
  })
  describe('arrows', () => {
    const isDisabled = (icon: string) =>
      fixture.debugElement
        .queryAll(By.directive(ButtonComponent))
        .find((button) => button.query(By.css(`ng-icon[name="${icon}"]`)))
        .componentInstance.disabled

    it('are enabled between the first and the last page', () => {
      expect(isDisabled('iconoirNavArrowLeft')).toBe(false)
      expect(isDisabled('iconoirNavArrowRight')).toBe(false)
    })
    it('disables the previous arrow on the first page', () => {
      fixture.componentRef.setInput('currentPage', 1)
      fixture.detectChanges()
      expect(isDisabled('iconoirNavArrowLeft')).toBe(true)
    })
    it('disables the next arrow on the last page', () => {
      fixture.componentRef.setInput('currentPage', 5)
      fixture.detectChanges()
      expect(isDisabled('iconoirNavArrowRight')).toBe(true)
    })
  })
  describe('visible pages', () => {
    it('follows the current page and the page count', () => {
      expect(component.visiblePages).toEqual([1, 2, 3, 4, 5])
      fixture.componentRef.setInput('pagesCount', 20)
      fixture.componentRef.setInput('currentPage', 10)
      fixture.detectChanges()
      expect(component.visiblePages).toEqual([
        1,
        '...',
        8,
        9,
        10,
        11,
        12,
        '...',
        20,
      ])
      expect(
        fixture.nativeElement.querySelector('[data-test=page-10]').className
      ).toContain('gn-ui-btn-black')
    })
  })
  describe('when clicking on page button', () => {
    beforeEach(() => {
      const paginationButton =
        fixture.nativeElement.querySelector('[data-test=page-4]')
      paginationButton.dispatchEvent(new Event('buttonClick'))
    })
    it('should access the requested page', () => {
      expect(requestedPage).toBe(4)
    })
  })
})
