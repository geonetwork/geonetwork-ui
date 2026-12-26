import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core'
import { AutocompleteComponent } from '@geonetwork-ui/ui/inputs'
import {
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import {
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
  Observable,
  Subscription,
  switchMap,
} from 'rxjs'
import { UserModel } from '@geonetwork-ui/common/domain/model/user'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { ContactCardComponent } from '../../../contact-card/contact-card.component'
import { ContactDetailsFormComponent } from '../../../contact-details/contact-details-form.component'
import {
  createFuzzyFilter,
  getIndividualDisplayName,
  toIndividual,
} from '@geonetwork-ui/util/shared'
import { map } from 'rxjs/operators'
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
  ],
})
export class FormFieldContactsComponent implements OnDestroy, OnChanges {
  private platformServiceInterface = inject(PlatformServiceInterface)
  private organizationsServiceInterface = inject(OrganizationsServiceInterface)
  private changeDetectorRef = inject(ChangeDetectorRef)

  @Input() value: Individual[]
  @Input() modelSpecifier: FormFieldModelSpecifier
  @Output() valueChange: EventEmitter<Individual[]> = new EventEmitter()

  contacts: Individual[] = []

  subscription: Subscription = new Subscription()

  allUsers$: Observable<UserModel[]>

  allOrganizations: Map<string, Organization> = new Map()

  constructor() {
    this.allUsers$ = this.platformServiceInterface.getUsers()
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
        contact.organization!.name
      )

      const updatedContact = {
        ...contact,
        organization:
          completeOrganization ??
          ({ name: contact.organization!.name } as Organization),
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
  displayWithFn: (user: UserModel) => string = (user) =>
    getIndividualDisplayName(toIndividual(user))

  /**
   * gn-ui-autocomplete
   */
  autoCompleteAction = (query: string) => {
    const fuzzyFilter = createFuzzyFilter(query)
    return this.allUsers$.pipe(
      switchMap((users) => [
        users.filter((user) => fuzzyFilter(user.username)),
      ]),
      map((results) => results.slice(0, 10)),
      debounceTime(300),
      distinctUntilChanged()
    )
  }

  /**
   * gn-ui-autocomplete
   */
  // FIXME: create the new element with createNewElementFn to apply the field newElementTemplate
  addContact(contact: UserModel) {
    const newContact = {
      firstName: contact.name ?? '',
      lastName: contact.surname ?? '',
      organization:
        this.allOrganizations.get(contact.organisation as string) ??
        ({ name: contact.organisation } as Organization),
      email: contact.email ?? '',
      role: 'point_of_contact',
      address: '',
      phone: '',
      position: '',
    } as Individual

    this.valueChange.emit([...this.value, newContact])
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe()
  }
}
