import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TruncatedTextComponent } from './truncated-text.component'
import { By } from '@angular/platform-browser'
import { CellPopinComponent } from '../cell-popin/cell-popin.component'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('TruncatedTextComponent', () => {
  let component: TruncatedTextComponent
  let fixture: ComponentFixture<TruncatedTextComponent>
  beforeAll(() => {
    global.ResizeObserver = class ResizeObserver {
      observe = jest.fn()
      unobserve = jest.fn()
      disconnect = jest.fn()
    }
  })
  const mockTextElement = (scrollWidth: number, clientWidth: number) => {
    component.textElement = {
      nativeElement: { scrollWidth, clientWidth },
    } as any
    component.ngAfterViewInit()
    fixture.detectChanges()
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
    }).compileComponents()

    fixture = TestBed.createComponent(TruncatedTextComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  afterEach(() => jest.restoreAllMocks())

  it('should create with default values', () => {
    expect(component).toBeTruthy()
    expect(component.text).toBe('')
    expect(component.isTextTruncated).toBe(false)
  })

  describe('text truncation', () => {
    it('should detect truncated text and show expand button', () => {
      mockTextElement(200, 100)
      expect(component.isTextTruncated).toBe(true)
      const button = fixture.debugElement.query(By.directive(ButtonComponent))
      expect(button).toBeTruthy()
    })

    it('should not show expand button for non-truncated text', () => {
      mockTextElement(100, 200)
      expect(component.isTextTruncated).toBe(false)
      const button = fixture.debugElement.query(By.directive(ButtonComponent))
      expect(button).toBeFalsy()
    })

    it('should only render the popin for truncated text', () => {
      const getPopin = () =>
        fixture.debugElement.query(By.directive(CellPopinComponent))
      expect(getPopin()).toBeFalsy()
      mockTextElement(200, 100)
      expect(getPopin()).toBeTruthy()
    })

    it('should check the truncation again when the text changes', () => {
      jest.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(200)
      fixture.componentRef.setInput('text', 'a much longer text')
      fixture.detectChanges()
      expect(component.isTextTruncated).toBe(true)
      expect(fixture.nativeElement.textContent).toContain('a much longer text')
    })

    it('should keep watching the displayed element when the text fits again', () => {
      const observe = component['resizeObserver'].observe as jest.Mock
      const getText = () => fixture.nativeElement.querySelector('.truncate')
      mockTextElement(200, 100)
      expect(getText().closest('gn-ui-cell-popin')).toBeTruthy()
      expect(observe).toHaveBeenLastCalledWith(getText())

      mockTextElement(100, 200)
      expect(getText().closest('gn-ui-cell-popin')).toBeNull()
      expect(observe).toHaveBeenLastCalledWith(getText())
    })
  })
})
