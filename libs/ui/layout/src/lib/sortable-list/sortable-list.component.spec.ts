import { Component, Input } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { SortableListComponent } from './sortable-list.component'

@Component({
  standalone: true,
  imports: [SortableListComponent],
  template: `<gn-ui-sortable-list
      [items]="items"
      [focusAddedItem]="focusAddedItem"
      [elementTemplate]="item"
    ></gn-ui-sortable-list>
    <ng-template #item let-item
      ><input [value]="item" /><input
    /></ng-template>`,
})
class HostComponent {
  items = ['a']
  focusAddedItem = true
}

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

  describe('focus on added item', () => {
    let host: ComponentFixture<HostComponent>
    const inputs = () => host.nativeElement.querySelectorAll('input')
    const render = async (items: string[]) => {
      host.componentInstance.items = items
      host.detectChanges()
      await host.whenStable()
    }

    beforeEach(async () => {
      host = TestBed.createComponent(HostComponent)
      ;(document.activeElement as HTMLElement)?.blur()
    })

    it('focuses the first item added to an empty list', async () => {
      await render([])
      await render(['a'])
      expect(document.activeElement).toBe(inputs()[0])
    })

    it('does not focus on the first render', async () => {
      await render(['a'])
      expect(document.activeElement).toBe(document.body)
    })

    it('focuses the first input of an added item', async () => {
      await render(['a'])
      await render(['a', 'b'])
      expect(document.activeElement).toBe(inputs()[2])
    })

    it('does not focus when several items are added or one is removed', async () => {
      await render(['a'])
      await render(['a', 'b', 'c'])
      expect(document.activeElement).toBe(document.body)
      await render(['a', 'b'])
      expect(document.activeElement).toBe(document.body)
    })

    it('does not focus unless enabled', async () => {
      host.componentInstance.focusAddedItem = false
      await render(['a'])
      await render(['a', 'b'])
      expect(document.activeElement).toBe(document.body)
    })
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
