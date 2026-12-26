import { ComponentFixture, TestBed } from '@angular/core/testing'

import { TextInputComponent } from './text-input.component'

describe('TextInputComponent', () => {
  let component: TextInputComponent
  let fixture: ComponentFixture<TextInputComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TextInputComponent],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(TextInputComponent)
    component = fixture.componentInstance
    fixture.componentRef.setInput('placeholder', 'Hint')
    fixture.detectChanges()
  })

  it('should create', () => {
    fixture.detectChanges()
    expect(component).toBeTruthy()
  })

  describe('accessible name', () => {
    const input = (): HTMLInputElement =>
      fixture.nativeElement.querySelector('input')
    it('is the placeholder by default', () => {
      expect(input().getAttribute('aria-label')).toBe('Hint')
      expect(input().hasAttribute('id')).toBe(false)
    })
    it('comes from a <label for> when an input id is given', () => {
      fixture.componentRef.setInput('inputId', 'my-field')
      fixture.detectChanges()
      expect(input().id).toBe('my-field')
      expect(input().hasAttribute('aria-label')).toBe(false)
    })
  })

  describe('autocomplete', () => {
    const input = (): HTMLInputElement =>
      fixture.nativeElement.querySelector('input')
    it('is not set by default', () => {
      expect(input().hasAttribute('autocomplete')).toBe(false)
    })
    it('tells the purpose of the field when given', () => {
      fixture.componentRef.setInput('autocomplete', 'email')
      fixture.detectChanges()
      expect(input().getAttribute('autocomplete')).toBe('email')
    })
  })

  describe('error reporting', () => {
    const input = (): HTMLInputElement =>
      fixture.nativeElement.querySelector('input')
    const error = (): HTMLElement =>
      fixture.nativeElement.querySelector('[data-test="textInputError"]')
    const type = (value: string) => {
      input().value = value
      input().dispatchEvent(new Event('input'))
      fixture.detectChanges()
    }
    beforeEach(() => {
      fixture.componentRef.setInput('type', 'url')
      fixture.componentRef.setInput('required', true)
      fixture.componentRef.setInput('errorMessage', 'Enter a full address')
      fixture.detectChanges()
    })
    it('reports nothing before the user types', () => {
      expect(input().hasAttribute('aria-invalid')).toBe(false)
      expect(input().hasAttribute('aria-describedby')).toBe(false)
      expect(error()).toBeNull()
    })
    it('shows the message and links it to the field when the value is not valid', () => {
      type('not a url')
      expect(input().getAttribute('aria-invalid')).toBe('true')
      expect(error().textContent.trim()).toBe('Enter a full address')
      expect(input().getAttribute('aria-describedby')).toBe(error().id)
    })
    it('reports an emptied required field', () => {
      type('https://example.com')
      expect(error()).toBeNull()
      type('')
      expect(input().getAttribute('aria-invalid')).toBe('true')
      expect(error()).not.toBeNull()
    })
    it('removes the message once the value is valid', () => {
      type('not a url')
      type('https://example.com')
      expect(input().hasAttribute('aria-invalid')).toBe(false)
      expect(input().hasAttribute('aria-describedby')).toBe(false)
      expect(error()).toBeNull()
    })
    it('marks the field invalid without a message when none is given', () => {
      fixture.componentRef.setInput('errorMessage', undefined)
      type('not a url')
      expect(input().getAttribute('aria-invalid')).toBe('true')
      expect(input().hasAttribute('aria-describedby')).toBe(false)
      expect(error()).toBeNull()
    })
  })

  it('shows no placeholder when none is given', () => {
    const noPlaceholderFixture = TestBed.createComponent(TextInputComponent)
    noPlaceholderFixture.detectChanges()
    expect(
      noPlaceholderFixture.nativeElement.querySelector('input').placeholder
    ).toBe('')
  })

  it('focuses its input when rendered with autofocus', async () => {
    const focusedFixture = TestBed.createComponent(TextInputComponent)
    focusedFixture.componentRef.setInput('autofocus', true)
    focusedFixture.detectChanges()
    await focusedFixture.whenStable()
    expect(document.activeElement).toBe(
      focusedFixture.nativeElement.querySelector('input')
    )
  })

  it('does not take the focus by default', async () => {
    await fixture.whenStable()
    expect(document.activeElement).not.toBe(
      fixture.nativeElement.querySelector('input')
    )
  })

  describe('text input', () => {
    let inputEl
    beforeEach(() => {
      fixture.detectChanges()
      inputEl = fixture.nativeElement.querySelector('input')
    })
    it('emits the value on a change event', () => {
      let emitted
      component.valueChange.subscribe((v) => (emitted = v))
      inputEl.value = 'Aaabcd'
      inputEl.dispatchEvent(new Event('change'))
      expect(emitted).toBe('Aaabcd')
    })
    it('emits the value on an input event', () => {
      let emitted
      component.valueChange.subscribe((v) => (emitted = v))
      inputEl.value = 'Aaabcd'
      inputEl.dispatchEvent(new Event('input'))
      expect(emitted).toBe('Aaabcd')
    })
    it('emits only unique values', () => {
      let emittedCount = 0
      component.valueChange.subscribe(() => emittedCount++)
      inputEl.value = 'Aaabcd'
      inputEl.dispatchEvent(new Event('input'))
      inputEl.value = 'Aaabcd'
      inputEl.dispatchEvent(new Event('input'))
      inputEl.value = 'bbb'
      inputEl.dispatchEvent(new Event('input'))
      expect(emittedCount).toBe(2)
    })
  })

  describe('input type', () => {
    let inputEl
    beforeEach(() => {
      inputEl = fixture.nativeElement.querySelector('input')
    })

    it('defaults to a text input', () => {
      expect(inputEl.type).toBe('text')
    })

    it('reflects the type input on the element', () => {
      fixture.componentRef.setInput('type', 'email')
      fixture.detectChanges()
      expect(inputEl.type).toBe('email')
    })
  })

  describe('suggestions', () => {
    it('renders no datalist by default', () => {
      const inputEl = fixture.nativeElement.querySelector('input')
      expect(fixture.nativeElement.querySelector('datalist')).toBeNull()
      expect(inputEl.getAttribute('list')).toBeNull()
    })

    it('links the input to a datalist of the suggestions', () => {
      fixture.componentRef.setInput('suggestions', ['BOOLEAN', 'TEXT'])
      fixture.detectChanges()
      const inputEl = fixture.nativeElement.querySelector('input')
      const datalist = fixture.nativeElement.querySelector('datalist')
      expect(inputEl.getAttribute('list')).toBe(datalist.id)
      expect(
        Array.from(datalist.querySelectorAll('option')).map(
          (option: HTMLOptionElement) => option.value
        )
      ).toEqual(['BOOLEAN', 'TEXT'])
    })

    it('gives each instance its own datalist id', () => {
      const otherFixture = TestBed.createComponent(TextInputComponent)
      expect(otherFixture.componentInstance.suggestionsId).not.toBe(
        component.suggestionsId
      )
    })
  })

  describe('isValid', () => {
    let inputEl: HTMLInputElement
    beforeEach(() => {
      inputEl = fixture.nativeElement.querySelector('input')
      // mock basic email check
      jest
        .spyOn(inputEl, 'checkValidity')
        .mockImplementation(
          () => inputEl.value === '' || inputEl.value.includes('@')
        )
    })

    describe('native validation', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('type', 'email')
      })

      it('returns false for an invalid email', () => {
        inputEl.value = 'not-an-email'
        component.inputModel.set('not-an-email')
        expect(component.isValid()).toBe(false)
      })

      it('returns true for a valid email', () => {
        inputEl.value = 'aaa@bbb.com'
        component.inputModel.set('aaa@bbb.com')
        expect(component.isValid()).toBe(true)
      })

      it('returns true for an empty field', () => {
        inputEl.value = ''
        component.inputModel.set('')
        expect(component.isValid()).toBe(true)
      })

      it('applies validation including with an initial value', () => {
        fixture.componentRef.setInput('value', 'not-an-email')
        expect(component.isValid()).toBe(false)
      })
    })

    describe('required', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('required', true)
      })

      it('returns true for non empty field', () => {
        component.inputModel.set('dadzadzad')
        expect(component.isValid()).toBe(true)
      })

      it('returns false for empty field', () => {
        component.inputModel.set('')
        expect(component.isValid()).toBe(false)
      })
    })
  })
})
