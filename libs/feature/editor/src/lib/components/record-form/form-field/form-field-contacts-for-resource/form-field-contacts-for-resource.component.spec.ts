import { ComponentFixture, TestBed } from '@angular/core/testing'
import {
  Individual,
  Organization,
  Role,
} from '@geonetwork-ui/common/domain/model/record'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { MockBuilder, MockProviders } from 'ng-mocks'
import { BehaviorSubject, of, throwError } from 'rxjs'
import { FormFieldContactsForResourceComponent } from './form-field-contacts-for-resource.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { someIndividualsFixture } from '@geonetwork-ui/common/fixtures'

const organizationBarbie: Organization = {
  name: 'Barbie Inc.',
}

const organizationGoogle: Organization = {
  name: 'Google',
}

describe('FormFieldContactsForResourceComponent', () => {
  let component: FormFieldContactsForResourceComponent
  let fixture: ComponentFixture<FormFieldContactsForResourceComponent>
  let platformServiceInterface: PlatformServiceInterface
  let organizationsServiceInterface: OrganizationsServiceInterface
  let notificationsService: NotificationsService

  beforeEach(() => {
    return MockBuilder(FormFieldContactsForResourceComponent)
  })

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        MockProviders(
          PlatformServiceInterface,
          OrganizationsServiceInterface,
          NotificationsService
        ),
      ],
    }).compileComponents()

    platformServiceInterface = TestBed.inject(PlatformServiceInterface)
    platformServiceInterface.searchContacts = jest.fn(() =>
      of([{ id: 'contact-1', title: 'Bob TheGreat - MyOrganization' }])
    )
    platformServiceInterface.getContact = jest.fn(() =>
      of(someIndividualsFixture()[0])
    )
    notificationsService = TestBed.inject(NotificationsService)
    organizationsServiceInterface = TestBed.inject(
      OrganizationsServiceInterface
    )
    organizationsServiceInterface.organisations$ = new BehaviorSubject([
      organizationBarbie,
      organizationGoogle,
    ])

    fixture = TestBed.createComponent(FormFieldContactsForResourceComponent)
    component = fixture.componentInstance
    component.value = []
    fixture.detectChanges()
  })

  it('should create the component', () => {
    expect(component).toBeTruthy()
  })

  describe('ngOnInit', () => {
    it('should initialize organizations', async () => {
      await component.ngOnInit()

      expect(component.allOrganizations.size).toBe(2)
    })
  })

  describe('addRoleToDisplay', () => {
    it('should add role to display and filter roles to pick', () => {
      const initialRolesToPick = [...component.rolesToPick]
      const roleToAdd = initialRolesToPick[0]

      component.addRoleToDisplay(roleToAdd)

      expect(component.roleSectionsToDisplay).toContain(roleToAdd)
      expect(component.rolesToPick).not.toContain(roleToAdd)
    })
  })

  describe('filterRolesToPick', () => {
    it('should filter roles already in roleSectionsToDisplay', () => {
      component.rolesToPick = ['custodian', 'owner'] as Role[]
      component.roleSectionsToDisplay = ['custodian'] as Role[]

      component.filterRolesToPick()

      expect(component.rolesToPick).toEqual(['owner'])
    })
  })

  describe('updateContactsForRessource', () => {
    it('should update contactsForRessourceByRole ', () => {
      const mockContact: Individual = {
        role: 'owner',
        organization: { name: 'Org1' } as Organization,
      } as Individual

      component.allOrganizations.set('Org1', { name: 'Org1' } as Organization)
      component.value = [mockContact]

      component.updateContactsForRessource()

      expect(component.contactsForRessourceByRole.get('owner')).toEqual([
        mockContact,
      ])
    })
  })

  describe('manageRoleSectionsToDisplay', () => {
    it('should add new roles to roleSectionsToDisplay', () => {
      const mockContact: Individual = {
        role: 'owner',
        organization: { name: 'Org1' } as Organization,
      } as Individual

      component.manageRoleSectionsToDisplay([mockContact])

      expect(component.roleSectionsToDisplay).toContain('owner')
    })
  })

  describe('removeContact', () => {
    it('should remove contact at specified index, and emit new contacts', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      const mockContacts: Individual[] = [
        {
          role: 'owner',
          organization: { name: 'Org1' } as Organization,
        } as Individual,
        {
          role: 'custodian',
          organization: { name: 'Org2' } as Organization,
        } as Individual,
      ]

      component.value = mockContacts
      component.removeContact(0)

      expect(spy).toHaveBeenCalledWith([mockContacts[1]])
    })
  })

  describe('handleContactsChanged', () => {
    it('should emit new contacts based on reordered dynamic elements', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      const mockContacts: Individual[] = [
        {
          role: 'owner',
          organization: { name: 'Org1' } as Organization,
        } as Individual,
        {
          role: 'owner',
          organization: { name: 'Org2' } as Organization,
        } as Individual,
      ]

      component.contactsForRessourceByRole.set('owner', [mockContacts[0]])
      component.contactsForRessourceByRole.set('owner', [mockContacts[1]])

      const reorderedElements = [mockContacts[1], mockContacts[0]]

      component.handleContactsChanged(reorderedElements, 'owner')

      expect(spy).toHaveBeenCalledWith([mockContacts[1], mockContacts[0]])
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
    it('should add the directory contact with the role of the section', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.value = [someIndividualsFixture()[1]]

      component.addContact(
        { id: 'contact-1', title: 'Bob TheGreat' },
        'custodian'
      )

      expect(platformServiceInterface.getContact).toHaveBeenCalledWith(
        'contact-1'
      )
      expect(spy).toHaveBeenCalledWith([
        someIndividualsFixture()[1],
        { ...someIndividualsFixture()[0], role: 'custodian' },
      ])
    })

    it('should notify an error when the contact cannot be loaded', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      const error = new Error('Unsupported contact fragment')
      platformServiceInterface.getContact = jest.fn(() =>
        throwError(() => error)
      )

      component.addContact({ id: 'contact-1', title: 'Bob TheGreat' }, 'owner')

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
