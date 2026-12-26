import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { debounce, debounceTime, map } from 'rxjs/operators'

type ValueModel = string | URL | Date | number

@Component({
  selector: 'gn-ui-record-field-simple',
  templateUrl: './record-field-simple.component.html',
  styleUrls: ['./record-field-simple.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class RecordFieldSimpleComponent<T extends ValueModel = ValueModel> {
  @Input() label: string
  @Input() fieldValue: T
  @Output() fieldValueChange = new EventEmitter<T>()
  @Input() readonly = false
  @Input() type: 'text' | 'rich' | 'url' | 'date' | 'number' = 'text'
  @Input() options?: string[]
  @Output() confirm = this.fieldValueChange.pipe(
    debounceTime(300),
    map((): void => undefined)
  )

  get dateValue() {
    return this.fieldValue as Date
  }
  get hasOptions() {
    return Array.isArray(this.options)
  }
  get isMissing() {
    return this.fieldValue === undefined && !this.hasOptions
  }
  get isSimpleText() {
    return !this.hasOptions && !this.isMissing && this.type === 'text'
  }
  get isRichText() {
    return !this.hasOptions && !this.isMissing && this.type === 'rich'
  }
  get isURL() {
    return !this.hasOptions && !this.isMissing && this.type === 'url'
  }
  get isDate() {
    return !this.hasOptions && !this.isMissing && this.type === 'date'
  }
  get isNumber() {
    return !this.hasOptions && !this.isMissing && this.type === 'number'
  }

  toDate(date: string): T {
    return new Date(date) as T
  }

  toURL(url: string): T {
    return new URL(url, window.location.toString()) as T
  }

  toNumber(number: string): T {
    return (parseFloat(number) || 0) as T
  }

  addValue() {
    switch (this.type) {
      case 'url':
        this.fieldValue = new URL('', window.location.toString()) as T
        break
      case 'date':
        this.fieldValue = new Date() as T
        break
      case 'rich':
      case 'text':
      default:
        this.fieldValue = '' as T
    }
    this.fieldValueChange.emit(this.fieldValue)
  }
}
