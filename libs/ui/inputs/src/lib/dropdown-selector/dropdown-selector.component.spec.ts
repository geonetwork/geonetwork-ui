import { ChangeDetectorRef } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { DropdownSelectorComponent } from './dropdown-selector.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('DropdownSelectorComponent', () => {
  let component: DropdownSelectorComponent
  let fixture: ComponentFixture<DropdownSelectorComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(DropdownSelectorComponent)
    component = fixture.componentInstance
    component.title = 'Title'
    component.choices = [
      { label: 'A', value: 'a' },
      { label: 'B', value: 'b' },
      { label: 'C', value: 'c' },
      {
        label: 'results.sortBy.popularity',
        value: ['desc', 'userSavedCount'],
      },
      {
        label: 'results.sortBy.dateStamp',
        value: ['desc', 'resourceDate.date'],
      },
    ]
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('items selection', () => {
    let emitted
    beforeEach(() => {
      component.selected = 'b'
      emitted = null
      component.selectValue.subscribe((v) => (emitted = v))
    })
    describe('when clicking an item with selectedValueExpectedAsObject', () => {
      it('emits the correct item as Json object', () => {
        component.onSelectValue({ label: 'A', value: 'a' })
        expect(emitted).toEqual('a')
      })
    })

    describe('when an existing value is provided', () => {
      beforeEach(() => {
        component.selected = 'b'
      })
      it('selects the corresponding choice', () => {
        expect(component.selectedChoice).toEqual({ label: 'B', value: 'b' })
      })
    })

    describe('when the provided value is an array', () => {
      beforeEach(() => {
        component.selected = ['desc', 'userSavedCount']
      })
      it('selects the corresponding choice', () => {
        expect(component.selectedChoice).toEqual({
          label: 'results.sortBy.popularity',
          value: ['desc', 'userSavedCount'],
        })
      })
    })

    describe('when the provided value is a nested array', () => {
      beforeEach(() => {
        component.selected = ['desc', 'resourceDate.date']
      })
      it('selects the corresponding choice', () => {
        expect(component.selectedChoice).toEqual({
          label: 'results.sortBy.dateStamp',
          value: ['desc', 'resourceDate.date'],
        })
      })
    })

    describe('when no selected value is provided', () => {
      beforeEach(() => {
        component.selected = undefined
      })
      it('selects the first choice', () => {
        expect(component.selectedChoice).toEqual({ label: 'A', value: 'a' })
      })
    })

    describe('when the selected value is not part of the choices', () => {
      beforeEach(() => {
        component.selected = 'blarg'
      })
      it('selects the first choice', () => {
        expect(component.selectedChoice).toEqual({ label: 'A', value: 'a' })
      })
    })
  })

  describe('overlay sizing', () => {
    describe('width', () => {
      beforeEach(() => {
        const originEl: HTMLElement =
          component.overlayOrigin.elementRef.nativeElement
        originEl.getBoundingClientRect = () =>
          ({
            width: 25,
            height: 20,
          }) as any
        component.openOverlay()
      })
      it('sets the width according to the toggle element', () => {
        expect(component.overlayWidth).toBe('25px')
      })
    })
    describe('max height (with maxRows set)', () => {
      beforeEach(() => {
        component.maxRows = 10
        component.openOverlay()
      })
      it('sets the max height according to the max rows input', () => {
        expect(component.overlayMaxHeight).toMatch('350px')
      })
    })
    describe('max height (with maxRows unset)', () => {
      beforeEach(() => {
        component.maxRows = undefined
        component.openOverlay()
      })
      it('sets the max height according to the max rows input', () => {
        // we don't need the exact measurement, just to make sure it's an actual value
        expect(component.overlayMaxHeight).toBe('none')
      })
    })
  })

  describe('accessibility', () => {
    const trigger = () =>
      fixture.nativeElement.querySelector(
        'gn-ui-button button'
      ) as HTMLButtonElement
    const refresh = () => {
      fixture.debugElement.injector.get(ChangeDetectorRef).markForCheck()
      fixture.detectChanges()
    }
    const open = async () => {
      const opened = component.openOverlay()
      refresh()
      await opened
    }
    afterEach(() => {
      component.closeOverlay()
      refresh()
    })

    it('names the trigger after the title and the visible choice', () => {
      expect(trigger().getAttribute('aria-label')).toBe(
        `Title, ${trigger().textContent.trim()}`
      )
    })
    it('drops the final punctuation of the title in the name', () => {
      component.title = 'Sort by:'
      refresh()
      expect(trigger().getAttribute('aria-label')).toBe(
        `Sort by, ${trigger().textContent.trim()}`
      )
    })
    it('uses the visible choice alone without a title', () => {
      component.title = ''
      refresh()
      expect(trigger().getAttribute('aria-label')).toBeNull()
      expect(trigger().getAttribute('aria-haspopup')).toBe('listbox')
      expect(trigger().getAttribute('aria-expanded')).toBe('false')
      expect(trigger().getAttribute('aria-controls')).toBeNull()
    })
    it('has no invalid aria-owns', () => {
      expect(
        fixture.nativeElement.querySelector('gn-ui-button[aria-owns]')
      ).toBeNull()
    })
    describe('when open', () => {
      beforeEach(open)
      it('tells which listbox the trigger controls', () => {
        const listbox = document.querySelector('[role=listbox]')
        expect(trigger().getAttribute('aria-expanded')).toBe('true')
        expect(trigger().getAttribute('aria-controls')).toBe(listbox.id)
        expect(listbox.getAttribute('aria-multiselectable')).toBeNull()
      })
      it('renders the choices as options', () => {
        const options = Array.from(document.querySelectorAll('[role=option]'))
        expect(options.length).toBe(5)
        expect(options.map((o) => o.getAttribute('aria-selected'))).toEqual([
          'true',
          'false',
          'false',
          'false',
          'false',
        ])
      })
      it('gives the focus back to the trigger on Escape', () => {
        document
          .querySelector('[role=listbox]')
          .dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
        expect(component.overlayOpen).toBe(false)
        expect(document.activeElement).toBe(trigger())
      })
      it('gives the focus back to the trigger after a choice', () => {
        ;(document.querySelectorAll('[role=option]')[1] as HTMLElement).click()
        expect(component.overlayOpen).toBe(false)
        expect(document.activeElement).toBe(trigger())
      })
    })
  })
})
