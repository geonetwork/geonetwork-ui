import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop'
import { CommonModule } from '@angular/common'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  viewChildren,
} from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import {
  matCloseOutline,
  matDragHandleOutline,
} from '@ng-icons/material-icons/outline'

@Component({
  selector: 'gn-ui-sortable-list',
  templateUrl: 'sortable-list.component.html',
  styleUrls: ['sortable-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    ButtonComponent,
    NgIconComponent,
  ],
  providers: [provideIcons({ matDragHandleOutline, matCloseOutline })],
})
export class SortableListComponent {
  @Input() elementTemplate: TemplateRef<unknown>
  @Input() items: unknown[]
  @Input() alignTop = false
  @Input() focusAddedItem = false // never focuses on first render: hide an empty list instead of removing it
  @Output() itemsOrderChange = new EventEmitter<unknown[]>()
  @Output() dragHandlePress = new EventEmitter<void>()

  private rows = viewChildren<ElementRef<HTMLElement>>('row')
  private renderedRowCount: number

  constructor() {
    afterRenderEffect(() => {
      const rows = this.rows()
      if (this.focusAddedItem && rows.length === this.renderedRowCount + 1) {
        rows.at(-1).nativeElement.querySelector('input')?.focus()
      }
      this.renderedRowCount = rows.length
    })
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(this.items, event.previousIndex, event.currentIndex)
    this.itemsOrderChange.emit([...this.items])
  }

  removeItem(index: number) {
    this.items = this.items.filter((_, i) => i !== index)
    this.itemsOrderChange.emit(this.items)
  }

  trackByFn(index: number) {
    return index
  }
}
