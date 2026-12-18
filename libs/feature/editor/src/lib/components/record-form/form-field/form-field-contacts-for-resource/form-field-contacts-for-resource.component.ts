import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  inject,
} from '@angular/core'
import {
  ContactPreview,
  Individual,
  Organization,
  Role,
  RoleLabels,
  RoleValues,
} from '@geonetwork-ui/common/domain/model/record'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { SortableListComponent } from '@geonetwork-ui/ui/layout'
import {
  AutocompleteComponent,
  AutocompleteItem,
  ButtonComponent,
  SwitchToggleComponent,
  SwitchToggleOption,
} from '@geonetwork-ui/ui/inputs'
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
import { ContactCardComponent } from '../../../contact-card/contact-card.component'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import { iconoirPlus } from '@ng-icons/iconoir'

@Component({
  selector: 'gn-ui-form-field-contacts-for-resource',
  templateUrl: './form-field-contacts-for-resource.component.html',
  styleUrls: ['./form-field-contacts-for-resource.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    AutocompleteComponent,
    ContactCardComponent,
    SortableListComponent,
    NgIconComponent,
    ButtonComponent,
    TranslatePipe,
    TranslateDirective,
    SwitchToggleComponent,
  ],
  providers: [
    provideIcons({ iconoirPlus }),
    provideNgIconsConfig({
      size: '1.5rem',
    }),
  ],
})
export class FormFieldContactsForResourceComponent
  implements OnChanges, OnInit
{
  private platformServiceInterface = inject(PlatformServiceInterface)
  private organizationsServiceInterface = inject(OrganizationsServiceInterface)
  private notificationsService = inject(NotificationsService)
  private translateService = inject(TranslateService)

  @Input() value: Individual[]
  @Output() valueChange: EventEmitter<Individual[]> = new EventEmitter()

  contactsForRessourceByRole: Map<Role, Individual[]> = new Map()
  roleValues = RoleValues

  rolesToPick: Role[] = this.roleValues.filter(
    (role) => role !== 'other' && role !== 'unspecified'
  )

  roleSectionsToDisplay: Role[] = []

  allOrganizations: Map<string, Organization> = new Map()

  linkedContactsSupported = toSignal(
    this.platformServiceInterface.supportsLinkedContacts(),
    { initialValue: false }
  )
  private contactModeOptionsByRole: Map<Role, SwitchToggleOption[]> = new Map()

  ngOnChanges() {
    this.updateContactsForRessource()
    this.manageRoleSectionsToDisplay(this.value)
    this.filterRolesToPick()
  }

  async ngOnInit(): Promise<void> {
    this.allOrganizations = new Map<string, Organization>(
      (
        await firstValueFrom(this.organizationsServiceInterface.organisations$)
      ).map((organization) => [organization.name, organization])
    )
    this.updateContactsForRessource()
    this.manageRoleSectionsToDisplay(this.value)
    this.filterRolesToPick()
  }

  addRoleToDisplay(roleToAdd: string) {
    this.roleSectionsToDisplay.push(roleToAdd)
    this.filterRolesToPick()
  }

  filterRolesToPick() {
    this.rolesToPick = this.rolesToPick.filter(
      (role) => !this.roleSectionsToDisplay.includes(role)
    )
  }

  updateContactsForRessource() {
    this.contactsForRessourceByRole = this.value.reduce((acc, contact) => {
      const completeOrganization = contact.organization
        ? this.allOrganizations.get(contact.organization.name)
        : null
      const organization = completeOrganization ?? contact.organization

      const updatedContact = {
        ...contact,
        ...(organization && { organization }),
      }

      if (!acc.has(contact.role)) {
        acc.set(contact.role, [])
      }

      acc.get(contact.role).push(updatedContact)

      return acc
    }, new Map<Role, Individual[]>())
  }

  manageRoleSectionsToDisplay(contactsForResource: Individual[]) {
    const roles = contactsForResource.map(
      (contact: Individual) => contact.role
    ) as Role[]

    roles.forEach((role: Role) => {
      if (!this.roleSectionsToDisplay.includes(role)) {
        this.roleSectionsToDisplay.push(role)
      }
    })
  }

  removeContact(index: number) {
    const newContactsforRessource = this.value.filter((_, i) => i !== index)
    this.valueChange.emit(newContactsforRessource)
  }

  handleContactsChanged(items: unknown[], role: Role) {
    const contacts = items as Individual[]

    this.contactsForRessourceByRole.set(role, contacts)

    const newControlValue = Array.from(
      this.contactsForRessourceByRole.values()
    ).flat()

    this.valueChange.emit(newControlValue)
  }

  contactModeOptions(role: Role): SwitchToggleOption[] {
    if (!this.contactModeOptionsByRole.has(role)) {
      this.contactModeOptionsByRole.set(role, createContactModeOptions())
    }
    return this.contactModeOptionsByRole.get(role)
  }

  contactMode(role: Role): ContactMode {
    return selectedContactMode(
      this.contactModeOptions(role),
      this.linkedContactsSupported()
    )
  }

  protected roleToLabel(role: string): string {
    return RoleLabels.get(role)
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
  addContact(item: AutocompleteItem, role: Role) {
    const preview = item as ContactPreview
    this.platformServiceInterface.getContact(preview.id).subscribe({
      next: (contact) =>
        this.valueChange.emit([
          ...this.value,
          contactFromDirectory(
            contact,
            role,
            this.contactMode(role),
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
