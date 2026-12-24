import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import { propagateToDocumentOnly } from '@geonetwork-ui/util/shared'
import { NgIcon, provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import { CommonModule } from '@angular/common'
import { matStar, matStarBorder } from '@ng-icons/material-icons/baseline'
import { ButtonComponent } from '../button/button.component'
import { TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-star-toggle',
  templateUrl: './star-toggle.component.html',
  styleUrls: ['./star-toggle.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: { class: 'inline-block relative align-middle cursor-pointer' },
  imports: [CommonModule, NgIcon, ButtonComponent, TranslatePipe],
  viewProviders: [
    provideIcons({ matStar, matStarBorder }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class StarToggleComponent {
  @Input() toggled!: boolean
  @Input() disabled = false
  @Input() displayLabel = false
  @Output() newValue = new EventEmitter<boolean>()
  showOverlay = false

  toggle(event: Event) {
    if (!this.disabled) {
      this.toggled = !this.toggled
      this.showOverlay = this.toggled
      this.newValue.emit(this.toggled)
    }
    propagateToDocumentOnly(event)
    event.preventDefault()
  }
}
