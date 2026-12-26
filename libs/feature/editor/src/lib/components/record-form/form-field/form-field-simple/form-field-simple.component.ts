import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { FormsModule } from '@angular/forms'

@Component({
  selector: 'gn-ui-form-field-simple',
  templateUrl: './form-field-simple.component.html',
  styleUrls: ['./form-field-simple.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [FormsModule],
})
export class FormFieldSimpleComponent<T = unknown> {
  @Input() type: 'text' | 'number'
  @Input() readonly = false
  @Input() invalid = false
  @Input() placeholder = ''
  @Input() value: T

  @Output() valueChange: EventEmitter<T> = new EventEmitter()
}
