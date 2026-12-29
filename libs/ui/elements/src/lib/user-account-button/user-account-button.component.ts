import { A11yModule } from '@angular/cdk/a11y'
import {
  ConnectedPosition,
  createCloseScrollStrategy,
  OverlayModule,
} from '@angular/cdk/overlay'
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Injector,
  Input,
  Output,
} from '@angular/core'
import { UserModel } from '@geonetwork-ui/common/domain/model/user/user.model'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { getUserDisplayName } from '@geonetwork-ui/util/shared'
import { NgIcon, provideIcons, provideNgIconsConfig } from '@ng-icons/core'
import { iconoirLogOut, iconoirProfileCircle } from '@ng-icons/iconoir'
import { TranslatePipe } from '@ngx-translate/core'
import { AvatarComponent } from '../avatar/avatar.component'

/**
 * Shows a link to the login page when there is no user; otherwise shows the user name,
 * and a panel with the user information and a logout button on click.
 */
@Component({
  selector: 'gn-ui-user-account-button',
  templateUrl: './user-account-button.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    A11yModule,
    AvatarComponent,
    ButtonComponent,
    NgIcon,
    OverlayModule,
    TranslatePipe,
  ],
  viewProviders: [
    provideIcons({ iconoirLogOut, iconoirProfileCircle }),
    provideNgIconsConfig({ size: '1.5em' }),
  ],
})
export class UserAccountButtonComponent {
  @Input() user: UserModel | null
  @Input() loginUrl: string
  @Input() showLabel = true
  @Output() logout = new EventEmitter<void>()

  panelOpen = false
  panelPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 8,
    },
  ]
  panelScrollStrategy = createCloseScrollStrategy(inject(Injector))

  get labelClass() {
    return this.showLabel
      ? 'mx-2 text-base leading-tight truncate max-w-48'
      : 'sr-only'
  }

  get displayName() {
    return getUserDisplayName(this.user)
  }

  togglePanel() {
    this.panelOpen = !this.panelOpen
  }

  closePanel() {
    this.panelOpen = false
  }
}
