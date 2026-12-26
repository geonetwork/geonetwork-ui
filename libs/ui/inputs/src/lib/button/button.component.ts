import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { propagateToDocumentOnly } from '@geonetwork-ui/util/shared'

@Component({
  selector: 'gn-ui-button',
  templateUrl: './button.component.html',
  styleUrls: ['./button.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: {
    '[attr.aria-label]': 'null',
    '[attr.aria-expanded]': 'null',
    '[attr.aria-pressed]': 'null',
    '[attr.aria-controls]': 'null',
    '[attr.aria-haspopup]': 'null',
  },
})
export class ButtonComponent {
  private btnClass = 'gn-ui-btn-default'

  @Input() set type(
    value:
      | 'primary'
      | 'secondary'
      | 'default'
      | 'outline'
      | 'light'
      | 'gray'
      | 'gray-light'
      | 'black'
      | 'primary-light'
  ) {
    // btn-classes are written in full to be picked up by tailwind
    switch (value) {
      case 'primary':
        this.btnClass = 'gn-ui-btn-primary'
        break
      case 'secondary':
        this.btnClass = 'gn-ui-btn-secondary'
        break
      case 'outline':
        this.btnClass = 'gn-ui-btn-outline'
        break
      case 'light':
        this.btnClass = 'gn-ui-btn-light'
        break
      case 'gray':
        this.btnClass = 'gn-ui-btn-gray'
        break
      case 'gray-light':
        this.btnClass = 'gn-ui-btn-gray-light'
        break
      case 'black':
        this.btnClass = 'gn-ui-btn-black'
        break
      case 'primary-light':
        this.btnClass = 'gn-ui-btn-primary-light'
        break
      case 'default':
      default:
        this.btnClass = 'gn-ui-btn-default'
        break
    }
  }

  @Input() disabled = false
  @Input() extraClass = ''

  /**
   * Accessible name of the button, required when it only contains an icon.
   * The ARIA inputs below are set on the inner <button>; they can be given as
   * plain attributes on <gn-ui-button> (e.g. `aria-label="..."`).
   */
  @Input('aria-label') ariaLabel?: string
  @Input('aria-expanded') ariaExpanded?: boolean | 'true' | 'false'
  @Input('aria-pressed') ariaPressed?: boolean | 'true' | 'false' | 'mixed'
  @Input('aria-controls') ariaControls?: string
  @Input('aria-haspopup') ariaHaspopup?:
    boolean | 'true' | 'false' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  @Output() buttonClick = new EventEmitter<Event>()

  get classList() {
    return `${this.btnClass} ${this.extraClass}`
  }

  handleClick(event: MouseEvent) {
    this.buttonClick.emit(event)
    event.preventDefault()
    propagateToDocumentOnly(event)
  }
}
