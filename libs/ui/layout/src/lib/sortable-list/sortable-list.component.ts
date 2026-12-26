import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop'
import { CommonModule } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  TemplateRef,
} from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import {
  matCloseOutline,
  matDragHandleOutline,
} from '@ng-icons/material-icons/outline'
import { TranslatePipe } from '@ngx-translate/core'

let nextKey = 0

@Component({
  selector: 'gn-ui-sortable-list',
  templateUrl: 'sortable-list.component.html',
  styleUrls: ['sortable-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    TranslatePipe,
    CommonModule,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    ButtonComponent,
    NgIconComponent,
  ],
  providers: [provideIcons({ matDragHandleOutline, matCloseOutline })],
})
export class SortableListComponent<T = unknown> implements OnChanges {
  @Input() elementTemplate: TemplateRef<unknown>
  @Input() items: T[]
  @Output() itemsOrderChange = new EventEmitter<T[]>()

  rows: { key: number; item: T }[] = []
  addedIndex: number | null = null // never set on the first render: don't wrap the list in an @if

  ngOnChanges({ items }: SimpleChanges) {
    if (!items) return
    this.rows =
      this.items?.map((item, i) => ({
        key: this.rows[i]?.key ?? nextKey++,
        item,
      })) ?? []
    const previousLength = items.previousValue?.length ?? 0
    this.addedIndex =
      !items.firstChange && items.currentValue?.length === previousLength + 1
        ? previousLength
        : null
  }

  drop(event: CdkDragDrop<string[]>) {
    moveItemInArray(this.rows, event.previousIndex, event.currentIndex)
    this.itemsOrderChange.emit(this.rows.map((row) => row.item))
  }

  removeItem(index: number) {
    this.rows = this.rows.filter((_, i) => i !== index)
    this.itemsOrderChange.emit(this.rows.map((row) => row.item))
  }
}
