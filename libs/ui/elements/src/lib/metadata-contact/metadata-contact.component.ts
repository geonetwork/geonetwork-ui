import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import {
  CatalogRecord,
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { ThumbnailComponent } from '../thumbnail/thumbnail.component'
import { NgIcon, provideIcons } from '@ng-icons/core'
import {
  matMailOutline,
  matOpenInNew,
  matPersonOutline,
} from '@ng-icons/material-icons/baseline'
import {
  matCallOutline,
  matLocationOnOutline,
} from '@ng-icons/material-icons/outline'
import { getAddressLines } from '@geonetwork-ui/util/shared'
import { TranslateDirective } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-metadata-contact',
  templateUrl: './metadata-contact.component.html',
  styleUrls: ['./metadata-contact.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [ThumbnailComponent, NgIcon, TranslateDirective],
  viewProviders: [
    provideIcons({
      matOpenInNew,
      matCallOutline,
      matMailOutline,
      matPersonOutline,
      matLocationOnOutline,
    }),
  ],
})
export class MetadataContactComponent {
  @Input() metadata: Partial<CatalogRecord>
  @Output() organizationClick = new EventEmitter<Organization>()
  @Output() contactClick = new EventEmitter<Individual>()

  get shownOrganization() {
    return this.metadata.ownerOrganization
  }

  get contacts() {
    return (
      (this.metadata.kind === 'service'
        ? this.metadata.contacts
        : this.metadata.contactsForResource) || []
    )
  }

  get address() {
    return getAddressLines(this.contacts[0]?.address)
  }

  onOrganizationClick() {
    this.organizationClick.emit(this.shownOrganization as Organization)
  }
}
