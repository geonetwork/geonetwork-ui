import { ComponentFixture, TestBed } from '@angular/core/testing'
import { PopoverComponent } from './popover.component'
import { ElementRef } from '@angular/core'

describe('PopoverComponent', () => {
  let component: PopoverComponent
  let fixture: ComponentFixture<PopoverComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PopoverComponent],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(PopoverComponent)
    component = fixture.componentInstance
    component.content = 'Test tooltip content'
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('should initialize tippy instance on view init', () => {
    const elementRef = new ElementRef(document.createElement('div'))
    component.popoverContent = elementRef
    component.ngAfterViewInit()
    expect(component['tippyInstance']).toBeDefined()
  })

  it('should destroy tippy instance on destroy', () => {
    const elementRef = new ElementRef(document.createElement('div'))
    component.popoverContent = elementRef
    component.ngAfterViewInit()
    let destroyCalled = false
    component['tippyInstance'].destroy = () => {
      destroyCalled = true
    }
    component.ngOnDestroy()
    expect(destroyCalled).toBe(true)
  })

  describe('keyboard and screen readers', () => {
    const trigger = (): HTMLElement =>
      fixture.nativeElement.querySelector('span')
    it('leaves the trigger out of the tab order without a label', () => {
      expect(trigger().hasAttribute('tabindex')).toBe(false)
      expect(trigger().hasAttribute('role')).toBe(false)
    })
    it('makes a named trigger reachable with the keyboard', () => {
      fixture.componentRef.setInput('label', 'More information')
      fixture.detectChanges()
      expect(trigger().getAttribute('tabindex')).toBe('0')
      expect(trigger().getAttribute('role')).toBe('button')
      expect(trigger().getAttribute('aria-label')).toBe('More information')
    })
    it('shows the popover with Enter, and hides it with Escape', () => {
      fixture.componentRef.setInput('label', 'More information')
      fixture.detectChanges()
      trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      expect(component['tippyInstance'].state.isVisible).toBe(true)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      expect(component['tippyInstance'].state.isVisible).toBe(false)
    })
    it('lets the Space key act on the content without a label', () => {
      const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      trigger().dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
    })
    it('keeps the popover open while the pointer is over it', () => {
      expect(component['tippyInstance'].props.interactive).toBe(true)
    })
  })
})
