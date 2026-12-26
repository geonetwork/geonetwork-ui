import { ChangeDetectorRef, ElementRef } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { MockBuilder, MockProvider } from 'ng-mocks'
import { BehaviorSubject } from 'rxjs'
import { RecordService } from '../../record.service'
import { NavigationBarComponent } from './navigation-bar.component'

jest.mock('@geonetwork-ui/util/app-config', () => ({
  getOptionalSearchConfig() {
    return {
      LIMIT: 10,
    }
  },
}))

describe('NavigationBarComponent', () => {
  let component: NavigationBarComponent
  let fixture: ComponentFixture<NavigationBarComponent>

  beforeEach(() => MockBuilder(NavigationBarComponent))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        MockProvider(RecordService, {
          back: jest.fn(),
          canEditFromUrl$: new BehaviorSubject(true),
          openEditUrl: jest.fn(),
        }),
      ],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(NavigationBarComponent)
    component = fixture.componentInstance
    component.mobileMenuRef = {
      nativeElement: document.createElement('div'),
    } as ElementRef
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  describe('HostListeners', () => {
    describe('onWindowScroll', () => {
      it('should set displayMobileMenu to false', () => {
        component.displayMobileMenu = true
        component.onWindowScroll()
        expect(component.displayMobileMenu).toBe(false)
      })
    })

    describe('onDocumentClick', () => {
      it('should set displayMobileMenu to false if open and click outside', () => {
        component.displayMobileMenu = true
        const event = {
          target: document.createElement('div'),
        } as unknown as MouseEvent
        component.onDocumentClick(event)
        expect(component.displayMobileMenu).toBe(false)
      })

      it('should not set displayMobileMenu to false if click inside menu', () => {
        component.displayMobileMenu = true
        const event = {
          target: component.mobileMenuRef.nativeElement,
        } as MouseEvent
        component.onDocumentClick(event)
        expect(component.displayMobileMenu).toBe(true)
      })

      it('should do nothing if displayMobileMenu is false', () => {
        component.displayMobileMenu = false
        const event = {
          target: document.createElement('div'),
        } as unknown as MouseEvent
        component.onDocumentClick(event)
        expect(component.displayMobileMenu).toBe(false)
      })
    })
  })
  describe('mobile menu', () => {
    const menuButton = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector('button[aria-expanded]')
    const refresh = () => {
      fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck()
      fixture.detectChanges()
    }
    beforeEach(() => {
      component.isMobile$ = new BehaviorSubject(true)
      refresh()
    })
    it('has a single control to open it, the other texts are not buttons', () => {
      const buttons = Array.from(
        fixture.nativeElement.querySelectorAll('button')
      ) as HTMLButtonElement[]
      expect(
        buttons.filter((b) => b.closest('[data-cy$="-mobile-title"]'))
      ).toEqual([])
      expect(
        fixture.nativeElement.querySelector('[data-cy="about-mobile-title"]')
          .tagName
      ).toBe('SPAN')
      expect(menuButton().getAttribute('aria-expanded')).toBe('false')
      expect(menuButton().hasAttribute('aria-controls')).toBe(false)
    })
    it('points to the menu when open', () => {
      menuButton().click()
      refresh()
      expect(menuButton().getAttribute('aria-expanded')).toBe('true')
      const menu = fixture.nativeElement.querySelector(
        `#${menuButton().getAttribute('aria-controls')}`
      )
      expect(menu.querySelector('[data-cy="about-mobile-menu"]')).toBeTruthy()
    })
    it('moves the focus through the open menu without scrolling', () => {
      menuButton().click()
      refresh()
      const items = Array.from(
        fixture.nativeElement.querySelectorAll('[data-cy$="-mobile-menu"]')
      ) as HTMLButtonElement[]
      const focus = jest.spyOn(items[0], 'focus')
      menuButton().focus()
      const tab = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      })
      menuButton().dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(true)
      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
      expect(document.activeElement).toBe(items[0])
      const shiftTab = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
      items[0].dispatchEvent(shiftTab)
      expect(document.activeElement).toBe(menuButton())
    })
    it('lets the focus leave the menu after its last item', () => {
      menuButton().click()
      refresh()
      const items = Array.from(
        fixture.nativeElement.querySelectorAll('[data-cy$="-mobile-menu"]')
      ) as HTMLButtonElement[]
      items[items.length - 1].focus()
      const tab = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      })
      items[items.length - 1].dispatchEvent(tab)
      expect(tab.defaultPrevented).toBe(false)
    })
    it('closes with Escape and gives the focus back to its button', () => {
      menuButton().click()
      refresh()
      menuButton().parentElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      refresh()
      expect(component.displayMobileMenu).toBe(false)
      expect(document.activeElement).toBe(menuButton())
    })
  })

  describe('#toggleMobileMenu', () => {
    it('should set displayMobileMenu true', () => {
      component.displayMobileMenu = false
      component.toggleMobileMenu()
      expect(component.displayMobileMenu).toBe(true)
    })
    it('should set displayMobileMenu false', () => {
      component.displayMobileMenu = true
      component.toggleMobileMenu()
      expect(component.displayMobileMenu).toBe(false)
    })
  })
})
