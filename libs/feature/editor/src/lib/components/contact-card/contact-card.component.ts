import { ChangeDetectionStrategy, Component, Input } from '@angular/core'
import { Individual } from '@geonetwork-ui/common/domain/model/record'
import { ThumbnailComponent } from '@geonetwork-ui/ui/elements'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { iconoirKeyframePlusIn, iconoirLink } from '@ng-icons/iconoir'
import { TranslatePipe } from '@ngx-translate/core'
import { MatTooltip } from '@angular/material/tooltip'

@Component({
  selector: 'gn-ui-contact-card',
  templateUrl: './contact-card.component.html',
  styleUrls: ['./contact-card.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [ThumbnailComponent, NgIconComponent, TranslatePipe, MatTooltip],
  providers: [provideIcons({ iconoirLink, iconoirKeyframePlusIn })],
})
export class ContactCardComponent {
  @Input() contact: Individual
  @Input() linkedContactsSupported = true

  get linked() {
    return !!this.contact.linkTo && this.linkedContactsSupported
  }
}
