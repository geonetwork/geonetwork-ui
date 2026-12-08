import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { ExpandableCellComponent } from './expandable-cell.component'

@Component({
  standalone: true,
  imports: [ExpandableCellComponent],
  template: `<gn-ui-expandable-cell
    label="Description"
    [preview]="preview"
    [(expanded)]="expanded"
  >
    <textarea data-test="content"></textarea>
  </gn-ui-expandable-cell>`,
})
class HostComponent {
  preview = ''
  expanded = false
}

describe('ExpandableCellComponent', () => {
  let fixture: ComponentFixture<HostComponent>
  let host: HostComponent

  const query = (dataTest: string) =>
    fixture.debugElement.query(By.css(`[data-test="${dataTest}"]`))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents()
    fixture = TestBed.createComponent(HostComponent)
    host = fixture.componentInstance
    fixture.detectChanges()
  })

  describe('collapsed', () => {
    it('shows the label as placeholder when there is no preview', () => {
      expect(
        query('expandable-cell-preview').nativeElement.textContent
      ).toContain('Description')
    })

    it('shows the preview', () => {
      host.preview = 'Some description'
      fixture.detectChanges()
      expect(
        query('expandable-cell-preview').nativeElement.textContent
      ).toContain('Some description')
    })

    it('hides the panel and its content', () => {
      expect(query('expandable-cell-panel')).toBeFalsy()
      expect(query('content')).toBeFalsy()
    })

    it('expands when the preview is clicked', () => {
      query('expandable-cell-preview').triggerEventHandler('buttonClick')
      fixture.detectChanges()
      expect(host.expanded).toBe(true)
      expect(query('expandable-cell-tab')).toBeTruthy()
      expect(
        query('expandable-cell-panel').query(By.css('[data-test="content"]'))
      ).toBeTruthy()
    })
  })

  describe('expanded', () => {
    beforeEach(() => {
      host.expanded = true
      fixture.detectChanges()
    })

    it('shows the label in the tab instead of the preview', () => {
      expect(query('expandable-cell-preview')).toBeFalsy()
      expect(query('expandable-cell-tab').nativeElement.textContent).toContain(
        'Description'
      )
    })

    it('collapses when the tab is clicked', () => {
      query('expandable-cell-tab').triggerEventHandler('buttonClick')
      fixture.detectChanges()
      expect(host.expanded).toBe(false)
      expect(query('expandable-cell-preview')).toBeTruthy()
    })
  })
})
