import { ComponentFixture, TestBed } from '@angular/core/testing'
import { SortableListComponent } from './sortable-list.component'

describe('SortableListComponent', () => {
  let component: SortableListComponent
  let fixture: ComponentFixture<SortableListComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SortableListComponent],
    }).compileComponents()

    fixture = TestBed.createComponent(SortableListComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('emits when a drag handle is pressed', () => {
    fixture.componentRef.setInput('items', ['a'])
    fixture.detectChanges()
    const pressed = jest.fn()
    component.dragHandlePress.subscribe(pressed)
    fixture.nativeElement
      .querySelector('[data-test="drag-handle"]')
      .dispatchEvent(new Event('pointerdown'))
    expect(pressed).toHaveBeenCalled()
  })

  describe('controls alignment', () => {
    const row = () => fixture.nativeElement.querySelector('.sortable-box')
    const removeButton = () =>
      fixture.nativeElement.querySelector('[data-test="remove-item"]')

    beforeEach(() => {
      fixture.componentRef.setInput('items', ['a'])
    })

    it('centers the controls by default', () => {
      fixture.detectChanges()
      expect(row().classList).toContain('items-center')
      expect(removeButton().classList).not.toContain('mt-3')
    })

    it('aligns the controls to the top with alignTop', () => {
      fixture.componentRef.setInput('alignTop', true)
      fixture.detectChanges()
      expect(row().classList).toContain('items-start')
      expect(row().classList).not.toContain('items-center')
      expect(removeButton().classList).toContain('mt-3')
    })
  })
})
