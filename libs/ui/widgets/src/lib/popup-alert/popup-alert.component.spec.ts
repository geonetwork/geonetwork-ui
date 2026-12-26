import { ComponentFixture, TestBed } from '@angular/core/testing'

import { PopupAlertComponent } from './popup-alert.component'
import { Component, Input } from '@angular/core'
import { By } from '@angular/platform-browser'
import { provideI18n } from '@geonetwork-ui/util/i18n'

@Component({
  template: '<gn-ui-popup-alert>{{message}}</gn-ui-popup-alert>',
  standalone: false,
})
class PopupAlertWrapperComponent {
  @Input() message
}

describe('PopupAlertComponent', () => {
  let wrapper: PopupAlertWrapperComponent
  let component: PopupAlertComponent
  let fixture: ComponentFixture<PopupAlertWrapperComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PopupAlertWrapperComponent],
      imports: [PopupAlertComponent],
      providers: [provideI18n()],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(PopupAlertWrapperComponent)
    wrapper = fixture.componentInstance
    component = fixture.debugElement.query(
      By.directive(PopupAlertComponent)
    ).componentInstance
  })

  it('should create', () => {
    fixture.detectChanges()
    expect(wrapper).toBeTruthy()
  })

  describe('#showDuration', () => {
    describe('with empty content', () => {
      beforeEach(() => {
        wrapper.message = ''
        fixture.detectChanges()
      })
      it('returns 3 seconds', () => {
        expect(component.showDuration).toEqual(3000)
      })
    })
    describe('with small content', () => {
      beforeEach(() => {
        wrapper.message = 'abcdefg'
        fixture.detectChanges()
      })
      it('returns 3 seconds', () => {
        expect(component.showDuration).toEqual(3000)
      })
    })
    describe('with long content', () => {
      beforeEach(() => {
        wrapper.message =
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse semper massa condimentum tortor auctor, vitae rhoncus nibh fringilla. Mauris ut volutpat purus. Mauris sed posuere quam. In ac ligula ut massa fermentum ornare. Pellentesque dignissim ex rutrum condimentum maximus. Ut placerat eleifend erat vel sodales. Sed nec lacus sodales, maximus mauris at, mollis libero. Nam vel ultricies metus. In sed placerat sem.'
        fixture.detectChanges()
      })
      it('returns more that 8 seconds', () => {
        expect(component.showDuration).toBeGreaterThan(8000)
      })
    })
  })

  describe('keyboard', () => {
    let toggle: HTMLButtonElement
    let message: HTMLElement
    beforeEach(() => {
      jest.useFakeTimers()
      wrapper.message = 'Something went wrong'
      fixture.detectChanges()
      toggle = fixture.nativeElement.querySelector(
        '[data-test="popupAlertToggle"]'
      )
      message = fixture.nativeElement.querySelector('[role="alert"]')
    })
    afterEach(() => jest.useRealTimers())

    it('folds back by itself, and the icon button says so', () => {
      expect(toggle.getAttribute('aria-expanded')).toBe('true')
      jest.advanceTimersByTime(component.showDuration)
      expect(component.expanded).toBe(false)
      expect(toggle.getAttribute('aria-expanded')).toBe('false')
      expect(toggle.getAttribute('aria-controls')).toBe(component.contentId)
    })
    it('shows the message again with the icon button', () => {
      jest.advanceTimersByTime(component.showDuration)
      toggle.click()
      expect(component.expanded).toBe(true)
    })
    it('shows the message again when the icon is tapped on a touch screen', () => {
      jest.advanceTimersByTime(component.showDuration)
      message.dispatchEvent(new MouseEvent('mouseenter'))
      toggle.focus()
      toggle.click()
      expect(component.expanded).toBe(true)
    })
    it('stays open while the focus is in it, and folds back once it leaves', () => {
      toggle.focus()
      jest.advanceTimersByTime(component.showDuration * 2)
      expect(component.expanded).toBe(true)
      toggle.dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, relatedTarget: null })
      )
      jest.advanceTimersByTime(component.showDuration)
      expect(component.expanded).toBe(false)
    })
    it('folds back with Escape', () => {
      message.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      expect(component.expanded).toBe(false)
    })
  })
})
