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
import { NgIcon, provideIcons } from '@ng-icons/core'
import { iconoirWarningCircle } from '@ng-icons/iconoir'
import { AutofocusDirective } from '@geonetwork-ui/util/shared'

let nextSuggestionsId = 0
let nextErrorId = 0

@Component({
  selector: 'gn-ui-text-input',
  templateUrl: './text-input.component.html',
  styleUrls: ['./text-input.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, FormsModule, AutofocusDirective, NgIcon],
  viewProviders: [provideIcons({ iconoirWarningCircle })],
})
export class TextInputComponent {
  value = input<string, string>('', {
    transform: (v: string) => {
      this.inputModel.set(v)
      // make sure the native element value is up to date
      // TODO: use form() signal when migrated to angular 22 for cleaner implementation
      if (this.inputRef()) {
        this.inputRef()!.nativeElement.value = v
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
  /** To name the field with a `<label for>`; it is named by its placeholder otherwise */
  inputId = input<string>()
  autocomplete = input<string>()
  errorMessage = input<string>()
  type = input('text', {
    transform: (type: string) => {
      // make sure the native element type is up to date
      // TODO: use form() signal when migrated to angular 22 for cleaner implementation
      if (this.inputRef()) {
        this.inputRef()!.nativeElement.type = type
      }
      return type
    },
  })

  valueChange = output<string>()

  inputModel = signal('')
  touched = signal(false)
  suggestionsId = `gn-ui-text-input-suggestions-${nextSuggestionsId++}`
  errorId = `gn-ui-text-input-error-${nextErrorId++}`
  inputRef = viewChild<ElementRef<HTMLInputElement>>('input')

  isValid = computed<boolean>(() => {
    const isValid = this.inputRef()!.nativeElement.checkValidity()
    const isEmpty = this.inputModel().trim() === ''
    const isRequired = this.required()
    return isValid && !(isEmpty && isRequired)
  })

  showsError = computed<boolean>(() => this.touched() && !this.isValid())

  private lastEmittedValue: string | undefined = undefined

  handleChange($event: Event) {
    const input = $event.target as HTMLInputElement
    const value = input.value
    this.touched.set(true)
    if (value === this.lastEmittedValue) return
    this.inputModel.set(value)
    this.lastEmittedValue = value
    this.valueChange.emit(value)
  }
}
