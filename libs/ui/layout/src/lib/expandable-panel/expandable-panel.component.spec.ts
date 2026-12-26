import { Component, NO_ERRORS_SCHEMA } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { ExpandablePanelComponent } from './expandable-panel.component'

@Component({
  template: `
    <gn-ui-expandable-panel>
      <ng-template #titleTemplate>
        <div>Custom Template</div>
      </ng-template>
    </gn-ui-expandable-panel>
  `,
  standalone: false,
})
class TestHostComponent {}
describe('ExpandablePanelComponent: Template title tests', () => {
  let fixture: ComponentFixture<TestHostComponent>
  beforeAll(() => {
    global.ResizeObserver = class ResizeObserver {
      observe = jest.fn()
      unobserve = jest.fn()
      disconnect = jest.fn()
    }
  })
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpandablePanelComponent],
      declarations: [TestHostComponent],
    }).compileComponents()

    fixture = TestBed.createComponent(TestHostComponent)
    fixture.detectChanges()
  })

  it('uses template when provided', () => {
    const customTitle = fixture.debugElement.query(
      By.css('[data-cy="expandable-panel-custom-title"]')
    )
    fixture.detectChanges()
    expect(customTitle).toBeTruthy()
    expect(customTitle.nativeElement.textContent).toBe('Custom Template')
  })
})

describe('ExpandablePanelComponent: Basic tests', () => {
  let component: ExpandablePanelComponent
  let fixture: ComponentFixture<ExpandablePanelComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExpandablePanelComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents()

    fixture = TestBed.createComponent(ExpandablePanelComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('click on title', () => {
    it('updates the collapsed property', () => {
      const el = fixture.debugElement.query(
        By.css('[data-cy="expandable-panel-header"]')
      ).nativeElement
      expect(component.collapsed).toBe(true)
      el.click()
      expect(component.collapsed).toBe(false)
      el.click()
      expect(component.collapsed).toBe(true)
    })
    it('remembers that the panel has been opened', () => {
      const el = fixture.debugElement.query(
        By.css('[data-cy="expandable-panel-header"]')
      ).nativeElement
      expect(component.hasBeenOpened).toBe(false)
      el.click()
      expect(component.hasBeenOpened).toBe(true)
      el.click()
      expect(component.hasBeenOpened).toBe(true)
    })
  })

  describe('header button', () => {
    const header = () =>
      fixture.debugElement.query(By.css('[data-cy="expandable-panel-header"]'))
        .nativeElement as HTMLButtonElement
    it('is a button', () => {
      expect(header().tagName).toBe('BUTTON')
      expect(header().type).toBe('button')
    })
    it('tells that the panel is collapsed', () => {
      expect(header().getAttribute('aria-expanded')).toBe('false')
      expect(header().getAttribute('aria-controls')).toBeNull()
    })
    it('tells that the panel is expanded and which content it shows', () => {
      header().click()
      fixture.detectChanges()
      const content = fixture.debugElement.query(
        By.css('[data-cy="expandable-panel-content"]')
      ).nativeElement
      expect(header().getAttribute('aria-expanded')).toBe('true')
      expect(content.id).toBeTruthy()
      expect(header().getAttribute('aria-controls')).toBe(content.id)
    })
  })

  describe('simple title rendering', () => {
    it('shows simple title when no template is provided', () => {
      fixture.componentRef.setInput('title', 'Simple Title')
      fixture.detectChanges()
      const titleElement = fixture.debugElement.query(
        By.css('[data-cy="expandable-panel-title"]')
      )
      expect(titleElement.nativeElement.textContent).toContain('Simple Title')
    })
  })

  describe('content rendering', () => {
    describe('when collapsed', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('collapsed', true)
        fixture.detectChanges()
      })
      it('hides content completely', () => {
        const el = fixture.debugElement.query(
          By.css('[data-cy="expandable-panel-content"]')
        )
        expect(el).toBeFalsy()
      })
    })
    describe('when not collapsed', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('collapsed', false)
        fixture.detectChanges()
      })
      it('shows content', () => {
        const el = fixture.debugElement.query(
          By.css('[data-cy="expandable-panel-content"]')
        )
        expect(el).toBeTruthy()
      })
    })
  })
})
