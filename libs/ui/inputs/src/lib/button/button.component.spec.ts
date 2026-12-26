import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'

import { ButtonComponent } from './button.component'

@Component({
  template: `<gn-ui-button aria-label="Close" aria-expanded="true"
    >x</gn-ui-button
  >`,
  imports: [ButtonComponent],
})
class StaticAttributesHostComponent {}

describe('ButtonComponent', () => {
  let component: ButtonComponent
  let fixture: ComponentFixture<ButtonComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonComponent],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(ButtonComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  const buttonClasses = () =>
    (fixture.debugElement.query(By.css('button')).nativeElement as HTMLElement)
      .classList

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  const button = () =>
    fixture.debugElement.query(By.css('button')).nativeElement as HTMLElement

  it('keeps the focus on the button after a click', () => {
    button().focus()
    button().click()
    expect(document.activeElement).toBe(button())
  })

  describe('ARIA attributes', () => {
    it('sets none by default', () => {
      ;[
        'aria-label',
        'aria-expanded',
        'aria-pressed',
        'aria-controls',
        'aria-haspopup',
      ].forEach((attr) => expect(button().hasAttribute(attr)).toBe(false))
    })
    it('sets them on the inner button', () => {
      fixture.componentRef.setInput('aria-label', 'Close')
      fixture.componentRef.setInput('aria-expanded', false)
      fixture.componentRef.setInput('aria-pressed', true)
      fixture.componentRef.setInput('aria-controls', 'panel')
      fixture.componentRef.setInput('aria-haspopup', 'listbox')
      fixture.detectChanges()
      expect(button().getAttribute('aria-label')).toBe('Close')
      expect(button().getAttribute('aria-expanded')).toBe('false')
      expect(button().getAttribute('aria-pressed')).toBe('true')
      expect(button().getAttribute('aria-controls')).toBe('panel')
      expect(button().getAttribute('aria-haspopup')).toBe('listbox')
    })
    it('does not leave the accessible name on the host', () => {
      fixture.componentRef.setInput('aria-label', 'Close')
      fixture.detectChanges()
      expect(fixture.nativeElement.hasAttribute('aria-label')).toBe(false)
    })
  })

  it('applies the class matching its type', () => {
    fixture.componentRef.setInput('type', 'primary')
    fixture.detectChanges()
    expect(buttonClasses()).toContain('gn-ui-btn-primary')
  })

  describe('ARIA attributes written as plain attributes', () => {
    it('moves them to the inner button', () => {
      const hostFixture = TestBed.createComponent(StaticAttributesHostComponent)
      hostFixture.detectChanges()
      const host = hostFixture.nativeElement.querySelector('gn-ui-button')
      const inner = host.querySelector('button')
      expect(inner.getAttribute('aria-label')).toBe('Close')
      expect(inner.getAttribute('aria-expanded')).toBe('true')
      expect(host.hasAttribute('aria-label')).toBe(false)
      expect(host.hasAttribute('aria-expanded')).toBe(false)
    })
  })
})
