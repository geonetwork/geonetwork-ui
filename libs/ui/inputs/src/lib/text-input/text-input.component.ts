import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import { NgClass } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { AutofocusDirective } from '@geonetwork-ui/util/shared'

let nextSuggestionsId = 0

@Component({
  selector: 'gn-ui-text-input',
  templateUrl: './text-input.component.html',
  styleUrls: ['./text-input.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, FormsModule, AutofocusDirective],
})
export class TextInputComponent {
  value = input<string, string>('', {
    transform: (v: string) => {
      this.inputModel.set(v)
      // make sure the native element value is up to date
      // TODO: use form() signal when migrated to angular 22 for cleaner implementation
      if (this.inputRef()) {
        this.inputRef().nativeElement.value = v
      }
      return v
    },
  })
  extraClass = input('')
  placeholder = input('')
  required = input(false)
  disabled = input<boolean>()
  suggestions = input<string[]>([])
  autofocus = input(false)
  type = input('text', {
    transform: (type: string) => {
      // make sure the native element type is up to date
      // TODO: use form() signal when migrated to angular 22 for cleaner implementation
      if (this.inputRef()) {
        this.inputRef().nativeElement.type = type
      }
      return type
    },
  })

  valueChange = output<string>()

  inputModel = signal('')
  suggestionsId = `gn-ui-text-input-suggestions-${nextSuggestionsId++}`
  inputRef = viewChild<ElementRef<HTMLInputElement>>('input')

  isValid = computed<boolean>(() => {
    const input = this.inputRef().nativeElement
    // the DOM of the server has no constraint validation
    const isValid =
      typeof input.checkValidity === 'function' ? input.checkValidity() : true
    const isEmpty = this.inputModel().trim() === ''
    const isRequired = this.required()
    return isValid && !(isEmpty && isRequired)
  })

  private lastEmittedValue: string | undefined = undefined

  handleChange($event: Event) {
    const input = $event.target as HTMLInputElement
    const value = input.value
    if (value === this.lastEmittedValue) return
    this.inputModel.set(value)
    this.lastEmittedValue = value
    this.valueChange.emit(value)
  }
}
