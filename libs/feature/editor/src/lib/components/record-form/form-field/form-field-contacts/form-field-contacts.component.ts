import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core'
import {
  AutocompleteComponent,
  AutocompleteItem,
  SwitchToggleComponent,
} from '@geonetwork-ui/ui/inputs'
import {
  ContactPreview,
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import {
  TranslateDirective,
  TranslatePipe,
  TranslateService,
} from '@ngx-translate/core'
import { firstValueFrom } from 'rxjs'
import { toSignal } from '@angular/core/rxjs-interop'
import {
  ContactMode,
  createContactModeOptions,
  contactFromDirectory,
  selectedContactMode,
} from '../../../../fields.config'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { ContactCardComponent } from '../../../contact-card/contact-card.component'
import { ContactDetailsFormComponent } from '../../../contact-details/contact-details-form.component'
import { SortableListComponent } from '@geonetwork-ui/ui/layout'
import { FormFieldModelSpecifier } from '../../../../models/editor-config.model'

@Component({
  selector: 'gn-ui-form-field-contacts',
  templateUrl: './form-field-contacts.component.html',
  styleUrls: ['./form-field-contacts.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    AutocompleteComponent,
    TranslateDirective,
    TranslatePipe,
    ContactCardComponent,
    ContactDetailsFormComponent,
    SortableListComponent,
    SwitchToggleComponent,
  ],
})
export class FormFieldContactsComponent implements OnChanges {
  private platformServiceInterface = inject(PlatformServiceInterface)
  private organizationsServiceInterface = inject(OrganizationsServiceInterface)
  private changeDetectorRef = inject(ChangeDetectorRef)
  private notificationsService = inject(NotificationsService)
  private translateService = inject(TranslateService)

  @Input() value: Individual[]
  @Input() modelSpecifier: FormFieldModelSpecifier
  @Output() valueChange: EventEmitter<Individual[]> = new EventEmitter()

  contacts: Individual[] = []

  allOrganizations: Map<string, Organization> = new Map()

  linkedContactsSupported = toSignal(
    this.platformServiceInterface.supportsLinkedContacts(),
    { initialValue: false }
  )
  contactModeOptions = createContactModeOptions()

  contactMode(): ContactMode {
    return selectedContactMode(
      this.contactModeOptions,
      this.linkedContactsSupported()
    )
  }

  async ngOnChanges(changes: SimpleChanges): Promise<void> {
    const contactsChanges = changes['value']

    if (contactsChanges.firstChange) {
      this.allOrganizations = new Map<string, Organization>(
        (
          await firstValueFrom(
            this.organizationsServiceInterface.organisations$
          )
        ).map((organization) => [organization.name, organization])
      )
    }

    if (contactsChanges.currentValue !== contactsChanges.previousValue) {
      this.updateContacts()

      this.changeDetectorRef.markForCheck()
    }
  }

  updateContacts() {
    this.contacts = this.value.reduce((acc, contact) => {
      const completeOrganization = this.allOrganizations.get(
        contact.organization.name
      )

      const updatedContact = {
        ...contact,
        organization:
          completeOrganization ??
          ({ name: contact.organization.name } as Organization),
      }

      acc.push(updatedContact)

      return acc
    }, [] as Individual[])
  }

  handleContactsChanged(items: unknown[]) {
    const contacts = items as Individual[]

    this.contacts = contacts

    this.valueChange.emit(contacts)
  }

  handleContactChanged(updatedContact: Individual, index: number) {
    const contacts = this.contacts.map((contact, i) =>
      i === index ? updatedContact : contact
    )

    this.handleContactsChanged(contacts)
  }

  /**
   * gn-ui-autocomplete
   */
  displayWithFn = (item: AutocompleteItem) => (item as ContactPreview).title

  /**
   * gn-ui-autocomplete
   */
  autoCompleteAction = (query: string) =>
    this.platformServiceInterface.searchContacts(query)

  /**
   * gn-ui-autocomplete
   */
  // FIXME: create the new element with createNewElementFn to apply the field newElementTemplate
  addContact(item: AutocompleteItem) {
    const preview = item as ContactPreview
    this.platformServiceInterface.getContact(preview.id).subscribe({
      next: (contact) =>
        this.valueChange.emit([
          ...this.value,
          contactFromDirectory(
            contact,
            'point_of_contact',
            this.contactMode(),
            this.platformServiceInterface.generateLinkToContact(preview.id)
          ),
        ]),
      error: (error: Error) =>
        this.notificationsService.showNotification(
          {
            type: 'error',
            title: this.translateService.instant(
              'editor.record.contactError.title'
            ),
            text: `${this.translateService.instant(
              'editor.record.contactError.body'
            )} ${error.message}`,
            closeMessage: this.translateService.instant(
              'editor.record.contactError.closeMessage'
            ),
          },
          undefined,
          error
        ),
    })
  }
}
