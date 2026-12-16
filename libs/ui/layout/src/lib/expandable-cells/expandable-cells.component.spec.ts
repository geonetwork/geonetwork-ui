import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { ExpandableCellDirective } from './expandable-cell.directive'
import { ExpandableCellsComponent } from './expandable-cells.component'

@Component({
  standalone: true,
  imports: [ExpandableCellsComponent, ExpandableCellDirective],
  template: `<gn-ui-expandable-cells [(expanded)]="expanded">
    <ng-template gnUiExpandableCell label="Description" [preview]="preview">
      <textarea data-test="description-content"></textarea>
    </ng-template>
    <ng-template gnUiExpandableCell label="Values">
      <div data-test="values-content"></div>
    </ng-template>
  </gn-ui-expandable-cells>`,
})
class HostComponent {
  preview = ''
  expanded: number | null = null
}

describe('ExpandableCellsComponent', () => {
  let fixture: ComponentFixture<HostComponent>
  let host: HostComponent

  const query = (dataTest: string) =>
    fixture.debugElement.query(By.css(`[data-test="${dataTest}"]`))
  const cell = (index: number) =>
    fixture.debugElement.queryAll(By.css('[data-test="expandable-cell"]'))[
      index
    ]
  const isExpanded = (index: number) =>
    cell(index).nativeElement.getAttribute('aria-expanded') === 'true'
  const click = (index: number) => {
    cell(index).triggerEventHandler('buttonClick')
    fixture.detectChanges()
  }
  const group = () =>
    fixture.debugElement.query(By.directive(ExpandableCellsComponent))
      .componentInstance as ExpandableCellsComponent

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
      expect(cell(0).nativeElement.textContent).toContain('Description')
      expect(isExpanded(0)).toBe(false)
    })

    it('shows the preview', () => {
      host.preview = 'Some description'
      fixture.detectChanges()
      expect(cell(0).nativeElement.textContent).toContain('Some description')
    })

    it('renders no panel and no content', () => {
      expect(query('expandable-cell-panel')).toBeFalsy()
      expect(query('description-content')).toBeFalsy()
      expect(query('values-content')).toBeFalsy()
    })
  })

  describe('expanding', () => {
    beforeEach(() => click(0))

    it('shows the content of the clicked cell in the panel', () => {
      expect(host.expanded).toBe(0)
      expect(isExpanded(0)).toBe(true)
      expect(cell(0).nativeElement.textContent).toContain('Description')
      expect(
        query('expandable-cell-panel').query(
          By.css('[data-test="description-content"]')
        )
      ).toBeTruthy()
      expect(query('values-content')).toBeFalsy()
    })

    it('collapses when the expanded cell is clicked again', () => {
      click(0)
      expect(host.expanded).toBe(null)
      expect(isExpanded(0)).toBe(false)
      expect(query('expandable-cell-panel')).toBeFalsy()
    })

    it('swaps the content of the same panel when another cell is expanded', () => {
      const panel = query('expandable-cell-panel').nativeElement
      click(1)
      expect(host.expanded).toBe(1)
      expect(isExpanded(0)).toBe(false)
      expect(isExpanded(1)).toBe(true)
      expect(query('expandable-cell-panel').nativeElement).toBe(panel)
      expect(query('description-content')).toBeFalsy()
      expect(query('values-content')).toBeTruthy()
    })

    it('squares the panel corner below the expanded cell', () => {
      const box = () =>
        query('expandable-cell-panel').query(By.css('.cell-panel-box'))
          .nativeElement.classList
      expect(box()).toContain('first-cell-active')
      expect(box()).not.toContain('last-cell-active')
      click(1)
      expect(box()).toContain('last-cell-active')
      expect(box()).not.toContain('first-cell-active')
    })
  })

  describe('animation', () => {
    it('animates the changes made by clicking the cells', () => {
      click(0)
      expect(group().animated()).toBe(true)
      click(0)
      expect(group().animated()).toBe(true)
    })

    it('does not animate the changes made from outside', () => {
      click(0)
      host.expanded = null
      fixture.detectChanges()
      expect(group().animated()).toBe(false)
      host.expanded = 1
      fixture.detectChanges()
      expect(group().animated()).toBe(false)
      click(1)
      expect(group().animated()).toBe(true)
    })
  })
})
