import { Component, Input } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { CdkDragDrop } from '@angular/cdk/drag-drop'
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

  it('renders nothing without items', () => {
    fixture.componentRef.setInput('items', [])
    fixture.detectChanges()
    expect(fixture.nativeElement.children.length).toBe(0)
  })

  describe('added item', () => {
    @Component({
      standalone: true,
      imports: [SortableListComponent],
      template: `<gn-ui-sortable-list
          [items]="items"
          [elementTemplate]="item"
        ></gn-ui-sortable-list>
        <ng-template #item let-added="added"
          ><span>{{ added }}</span></ng-template
        >`,
    })
    class AddedHostComponent {
      @Input() items: string[]
    }

    let host: ComponentFixture<AddedHostComponent>
    const render = (items: string[]) => {
      host.componentRef.setInput('items', items)
      host.detectChanges()
    }
    const addedFlags = () =>
      [...host.nativeElement.querySelectorAll('span')].map(
        (span) => span.textContent
      )

    beforeEach(() => {
      host = TestBed.createComponent(AddedHostComponent)
    })

    it('flags no item on the first render', () => {
      render(['a'])
      expect(addedFlags()).toEqual(['false'])
    })

    it('flags a single appended item', () => {
      render(['a'])
      render(['a', 'b'])
      expect(addedFlags()).toEqual(['false', 'true'])
    })

    it('flags the first item added to an empty or missing list', () => {
      render(undefined)
      render(['a'])
      expect(addedFlags()).toEqual(['true'])
    })

    it('flags nothing when several items are added, one is removed or one is edited', () => {
      render(['a'])
      render(['a', 'b', 'c'])
      expect(addedFlags()).toEqual(['false', 'false', 'false'])
      render(['a', 'b'])
      expect(addedFlags()).toEqual(['false', 'false'])
      render(['a', 'b', 'c'])
      render(['a', 'b', 'd'])
      expect(addedFlags()).toEqual(['false', 'false', 'false'])
    })
  })

  describe('row identity', () => {
    @Component({
      standalone: true,
      imports: [SortableListComponent],
      template: `<gn-ui-sortable-list
          [items]="items"
          [elementTemplate]="item"
          (itemsOrderChange)="items = $event"
        ></gn-ui-sortable-list>
        <ng-template #item let-item
          ><span>{{ item.name }}</span></ng-template
        >`,
    })
    class RowsHostComponent {
      items = [{ name: 'a' }, { name: 'b' }, { name: 'c' }]
    }

    let host: ComponentFixture<RowsHostComponent>
    let list: SortableListComponent
    const rows = (): HTMLElement[] => [
      ...host.nativeElement.querySelectorAll('span'),
    ]
    let initialRows: HTMLElement[]
    const initialRowIndexes = () =>
      rows().map((row) => initialRows.indexOf(row))

    beforeEach(() => {
      host = TestBed.createComponent(RowsHostComponent)
      host.detectChanges()
      list = host.debugElement.children[0].componentInstance
      initialRows = rows()
    })

    it('moves the rows with their items when dropped', () => {
      list.drop({ previousIndex: 0, currentIndex: 2 } as CdkDragDrop<string[]>)
      host.detectChanges()
      expect(initialRowIndexes()).toEqual([1, 2, 0])
      expect(rows().map((row) => row.textContent)).toEqual(['b', 'c', 'a'])
    })

    it('keeps the rows of the remaining items when one is removed', () => {
      list.removeItem(1)
      host.detectChanges()
      expect(initialRowIndexes()).toEqual([0, 2])
    })

    it('keeps the row of an edited item', () => {
      host.componentInstance.items = [
        { name: 'z' },
        ...host.componentInstance.items.slice(1),
      ]
      host.detectChanges()
      expect(initialRowIndexes()).toEqual([0, 1, 2])
      expect(rows()[0].textContent).toBe('z')
    })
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
})
