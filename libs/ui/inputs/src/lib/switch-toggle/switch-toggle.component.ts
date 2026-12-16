import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { MatButtonToggleModule } from '@angular/material/button-toggle'
import { TranslatePipe } from '@ngx-translate/core'

export type SwitchToggleOption = {
  label: string
  value?: unknown
  checked: boolean
}

@Component({
  selector: 'gn-ui-switch-toggle',
  templateUrl: './switch-toggle.component.html',
  styleUrls: ['./switch-toggle.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [MatButtonToggleModule, TranslatePipe],
})
export class SwitchToggleComponent {
  @Input() options: SwitchToggleOption[]
  @Input() ariaLabel? = ''
  @Input() extraClasses? = ''
  @Input() disabled? = false
  @Output() selectedValue = new EventEmitter<SwitchToggleOption>()

  onChange(selectedOption: SwitchToggleOption) {
    this.options.forEach(
      (option) => (option.checked = option.label === selectedOption.label)
    )

    this.selectedValue.emit(selectedOption)
  }
}
