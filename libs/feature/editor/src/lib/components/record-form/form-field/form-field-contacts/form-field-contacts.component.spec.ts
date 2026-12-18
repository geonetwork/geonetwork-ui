import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormFieldContactsComponent } from './form-field-contacts.component'
import { ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { BehaviorSubject, of, throwError } from 'rxjs'
import {
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { MockBuilder, MockInstance, MockProvider, ngMocks } from 'ng-mocks'
import { SwitchToggleComponent } from '@geonetwork-ui/ui/inputs'
import { SortableListComponent } from '@geonetwork-ui/ui/layout'
import { ContactCardComponent } from '../../../contact-card/contact-card.component'
import { ContactDetailsFormComponent } from '../../../contact-details/contact-details-form.component'
import {
  barbieIncOrganizationFixture,
  someIndividualsFixture,
  someOrganizationsFixture,
} from '@geonetwork-ui/common/fixtures'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'

describe('FormFieldContactsComponent', () => {
  MockInstance.scope()

  let component: FormFieldContactsComponent
  let fixture: ComponentFixture<FormFieldContactsComponent>
  let platformServiceInterface: PlatformServiceInterface
  let organizationsServiceInterface: OrganizationsServiceInterface
  let changeDetectorRef: ChangeDetectorRef
  let notificationsService: NotificationsService
  let linkedContactsSupported: BehaviorSubject<boolean>

  beforeEach(() => {
    return MockBuilder(FormFieldContactsComponent).keep(SortableListComponent)
  })

  beforeEach(() => {
    linkedContactsSupported = new BehaviorSubject(true)
    TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        MockProvider(OrganizationsServiceInterface),
        MockProvider(PlatformServiceInterface, {
          searchContacts: jest.fn(() =>
            of([{ id: 'contact-1', title: 'Bob TheGreat - MyOrganization' }])
          ),
          getContact: jest.fn(() => of(someIndividualsFixture()[0])),
          generateLinkToContact: jest.fn(
            (id) => `local://srv/api/registries/entries/${id}`
          ),
          supportsLinkedContacts: jest.fn(() => linkedContactsSupported),
        }),
        MockProvider(NotificationsService),
        MockProvider(ChangeDetectorRef, {
          markForCheck: jest.fn().mockReturnValue({}),
        }),
      ],
    }).overrideComponent(FormFieldContactsComponent, {
      set: {
        changeDetection: ChangeDetectionStrategy.Default,
      },
    })

    fixture = TestBed.createComponent(FormFieldContactsComponent)
    component = fixture.componentInstance

    changeDetectorRef = TestBed.inject(ChangeDetectorRef)
    platformServiceInterface = TestBed.inject(PlatformServiceInterface)
    notificationsService = TestBed.inject(NotificationsService)
    organizationsServiceInterface = TestBed.inject(
      OrganizationsServiceInterface
    )

    organizationsServiceInterface.organisations$ = new BehaviorSubject(
      someOrganizationsFixture()
    )

    component.value = []

    fixture.detectChanges()
  })

  it('should create the component', () => {
    expect(component).toBeTruthy()
  })

  describe('contact mode toggle', () => {
    it('is shown with link selected when the platform supports linked contacts', () => {
      const toggle = ngMocks.findInstance(SwitchToggleComponent)
      expect(toggle.options).toBe(component.contactModeOptions)
      expect(toggle.options.find((option) => option.checked).value).toBe('link')
      expect(component.contactMode()).toBe('link')
    })
    it('is hidden when the platform does not support linked contacts', () => {
      linkedContactsSupported.next(false)
      fixture.detectChanges()
      expect(ngMocks.findInstances(SwitchToggleComponent)).toEqual([])
    })
    it('inserts contacts when the platform does not support linked contacts', () => {
      linkedContactsSupported.next(false)
      expect(component.contactMode()).toBe('insert')
    })
    it('follows the selected option', () => {
      ngMocks
        .findInstance(SwitchToggleComponent)
        .options.forEach(
          (option) => (option.checked = option.value === 'insert')
        )
      expect(component.contactMode()).toBe('insert')
    })
  })

  describe('ngOnChanges', () => {
    it('should initialize allOrganizations on first change', async () => {
      const orgs: Organization[] = [{ name: 'Org1' }, { name: 'Org2' }]
      organizationsServiceInterface.organisations$ = of(orgs)

      component.value = []
      await component.ngOnChanges({
        value: {
          currentValue: [],
          previousValue: undefined,
          firstChange: true,
          isFirstChange: () => true,
        },
      })

      expect(component.allOrganizations.size).toBe(2)
      expect(component.allOrganizations.get('Org1')).toEqual({ name: 'Org1' })
      expect(component.allOrganizations.get('Org2')).toEqual({ name: 'Org2' })
    })

    it('should update contacts and mark for check when value changes', async () => {
      jest.spyOn(component, 'updateContacts')

      component.value = []
      await component.ngOnChanges({
        value: {
          currentValue: [],
          previousValue: null,
          firstChange: false,
          isFirstChange: () => false,
        },
      })

      expect(component.updateContacts).toHaveBeenCalled()
    })
  })

  describe('editable details', () => {
    it('shows the details of inserted contacts, and linked contacts read-only', () => {
      const [inserted, linked] = someIndividualsFixture()
      component.modelSpecifier = 'contact:editableDetails'
      component.contacts = [
        inserted,
        { ...linked, linkTo: 'local://srv/api/registries/entries/contact-2' },
      ]
      fixture.detectChanges()

      expect(
        ngMocks.findInstances(ContactDetailsFormComponent).map((c) => c.contact)
      ).toEqual([inserted])
      expect(
        ngMocks.findInstances(ContactCardComponent).map((c) => c.contact.email)
      ).toEqual([linked.email])
    })

    it('keeps a contact with a link editable when linked contacts are not supported', () => {
      const contact = {
        ...someIndividualsFixture()[0],
        linkTo: 'local://srv/api/registries/entries/contact-1',
      }
      linkedContactsSupported.next(false)
      component.modelSpecifier = 'contact:editableDetails'
      component.contacts = [contact]
      fixture.detectChanges()

      expect(
        ngMocks.findInstances(ContactDetailsFormComponent).map((c) => c.contact)
      ).toEqual([contact])
    })
  })

  describe('updateContacts', () => {
    beforeEach(async () => {
      await component.ngOnChanges({
        value: {
          currentValue: [],
          previousValue: undefined,
          firstChange: true,
          isFirstChange: () => true,
        },
      })
    })

    it('should update contacts with complete organization data', () => {
      component.value = [
        {
          ...someIndividualsFixture()[0],
          organization: { name: barbieIncOrganizationFixture().name },
        },
        {
          ...someIndividualsFixture()[1],
          organization: { name: barbieIncOrganizationFixture().name },
        },
      ]

      component.updateContacts()

      expect(component.contacts.length).toBe(2)
      expect(component.contacts[0].organization).toEqual(
        barbieIncOrganizationFixture()
      )
      expect(component.contacts[1].organization).toEqual(
        barbieIncOrganizationFixture()
      )
    })
  })

  describe('handleContactsChanged', () => {
    it('should update contacts and emit valueChange', () => {
      const contacts: Individual[] = someIndividualsFixture()
      jest.spyOn(component.valueChange, 'emit')

      component.handleContactsChanged(contacts)

      expect(component.contacts).toEqual(contacts)
      expect(component.valueChange.emit).toHaveBeenCalledWith(contacts)
    })
  })

  describe('autoCompleteAction', () => {
    it('should search contacts in the directory', () => {
      let results
      component.autoCompleteAction('bob').subscribe((r) => (results = r))

      expect(platformServiceInterface.searchContacts).toHaveBeenCalledWith(
        'bob'
      )
      expect(results).toEqual([
        { id: 'contact-1', title: 'Bob TheGreat - MyOrganization' },
      ])
    })
  })

  describe('displayWithFn', () => {
    it('should display the contact title', () => {
      expect(
        component.displayWithFn({ id: 'contact-1', title: 'Bob TheGreat' })
      ).toBe('Bob TheGreat')
    })
  })

  describe('addContact', () => {
    it('should link the directory contact as point of contact', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.value = [someIndividualsFixture()[1]]

      component.addContact({ id: 'contact-1', title: 'Bob TheGreat' })

      expect(platformServiceInterface.getContact).toHaveBeenCalledWith(
        'contact-1'
      )
      expect(spy).toHaveBeenCalledWith([
        someIndividualsFixture()[1],
        {
          ...someIndividualsFixture()[0],
          role: 'point_of_contact',
          linkTo: 'local://srv/api/registries/entries/contact-1',
        },
      ])
    })

    it('should insert a copy of the directory contact in insert mode', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.value = []
      component.contactModeOptions.forEach(
        (option) => (option.checked = option.value === 'insert')
      )

      component.addContact({ id: 'contact-1', title: 'Bob TheGreat' })

      expect(spy.mock.calls[0][0][0]).not.toHaveProperty('linkTo')
    })

    it('should notify an error when the contact cannot be loaded', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      const error = new Error('Unsupported contact fragment')
      platformServiceInterface.getContact = jest.fn(() =>
        throwError(() => error)
      )

      component.addContact({ id: 'contact-1', title: 'Bob TheGreat' })

      expect(spy).not.toHaveBeenCalled()
      expect(notificationsService.showNotification).toHaveBeenCalledWith(
        {
          type: 'error',
          title: 'editor.record.contactError.title',
          text: 'editor.record.contactError.body Unsupported contact fragment',
          closeMessage: 'editor.record.contactError.closeMessage',
        },
        undefined,
        error
      )
    })
  })
})
