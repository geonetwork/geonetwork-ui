import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { PaginationComponent } from './pagination.component'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('PaginationComponent', () => {
  let component: PaginationComponent
  let fixture: ComponentFixture<PaginationComponent>
  let requestedPage: number

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
    }).compileComponents()

    fixture = TestBed.createComponent(PaginationComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('currentPage', 2)
    fixture.componentRef.setInput('pagesCount', 5)
    component.pageChange.subscribe((page) => (requestedPage = page))
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('next button', () => {
    let btn: ButtonComponent
    beforeEach(() => {
      btn = fixture.debugElement.queryAll(By.directive(ButtonComponent))[0]
        ?.componentInstance
    })
    it('is displayed by default', () => {
      expect(btn).toBeTruthy()
    })
    it('is hidden if hideButton = true', () => {
      fixture.componentRef.setInput('hideButton', true)
      fixture.detectChanges()
      expect(
        fixture.debugElement.queryAll(By.directive(ButtonComponent)).length
      ).toBe(2)
    })
    it('is disabled if last page', () => {
      fixture.componentRef.setInput('currentPage', 5)
      fixture.detectChanges()
      expect(btn.disabled).toBe(true)
    })
    it('goes to next page', () => {
      btn.buttonClick.emit()
      expect(requestedPage).toBe(3)
    })
  })

  describe('prev and next buttons', () => {
    let prevButton: ButtonComponent
    let nextButton: ButtonComponent
    beforeEach(() => {
      prevButton = fixture.debugElement.queryAll(
        By.directive(ButtonComponent)
      )[1].componentInstance
      nextButton = fixture.debugElement.queryAll(
        By.directive(ButtonComponent)
      )[2].componentInstance
    })
    it('prev button disabled if first page', () => {
      fixture.componentRef.setInput('currentPage', 1)
      fixture.detectChanges()
      expect(prevButton.disabled).toBe(true)
    })
    it('prev button enabled if not first page', () => {
      fixture.componentRef.setInput('currentPage', 2)
      fixture.detectChanges()
      expect(prevButton.disabled).toBe(false)
    })
    it('asks for the previous page', () => {
      prevButton.buttonClick.emit()
      expect(requestedPage).toBe(1)
    })
    it('next button disabled if last page', () => {
      fixture.componentRef.setInput('currentPage', 5)
      fixture.detectChanges()
      expect(nextButton.disabled).toBe(true)
    })
    it('next button enabled if not last page', () => {
      fixture.componentRef.setInput('currentPage', 4)
      fixture.detectChanges()
      expect(nextButton.disabled).toBe(false)
    })
    it('asks for the next page', () => {
      nextButton.buttonClick.emit()
      expect(requestedPage).toBe(3)
    })
  })

  describe('page number', () => {
    let input: HTMLInputElement
    beforeEach(async () => {
      await Promise.resolve()
      input = fixture.nativeElement.querySelector('input')
    })
    const type = (value: string) => {
      input.value = value
      input.dispatchEvent(new Event('input'))
    }
    it('follows the current page', async () => {
      expect(input.value).toBe('2')
      fixture.componentRef.setInput('currentPage', 4)
      fixture.detectChanges()
      await Promise.resolve()
      expect(input.value).toBe('4')
    })
    it('asks for the typed page', () => {
      type('4')
      expect(requestedPage).toBe(4)
    })
    it('stays between the first and the last page', () => {
      type('12')
      expect(requestedPage).toBe(5)
      type('-3')
      expect(requestedPage).toBe(1)
    })
  })
})
