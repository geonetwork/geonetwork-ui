import { ComponentFixture, TestBed } from '@angular/core/testing'
import { ContactCardComponent } from './contact-card.component'
import {
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { CommonModule } from '@angular/common'
import {
  AutocompleteComponent,
  ButtonComponent,
} from '@geonetwork-ui/ui/inputs'
import { ChangeDetectionStrategy } from '@angular/core'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('ContactCardComponent', () => {
  let component: ContactCardComponent
  let fixture: ComponentFixture<ContactCardComponent>

  const mockContact: Individual = {
    firstName: 'John',
    lastName: 'Doe',
    organization: { name: 'Org1' } as Organization,
    email: 'john.doe@example.com',
    role: 'admin',
    address: '',
    phone: '',
    position: '',
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, ButtonComponent, ContactCardComponent],
      providers: [provideI18n()],
    })
      .overrideComponent(AutocompleteComponent, {
        set: { changeDetection: ChangeDetectionStrategy.Default },
      })
      .compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(ContactCardComponent)
    component = fixture.componentInstance
    component.contact = mockContact
    fixture.detectChanges()
  })

  it('should create the component', () => {
    expect(component).toBeTruthy()
  })

  it('should mark an inserted contact', () => {
    expect(
      fixture.nativeElement.querySelector('[data-test="contactCardInserted"]')
    ).not.toBeNull()
    expect(
      fixture.nativeElement.querySelector('[data-test="contactCardLinked"]')
    ).toBeNull()
  })

  it('should mark a linked contact', () => {
    fixture.componentRef.setInput('contact', {
      ...mockContact,
      linkTo: 'local://srv/api/registries/entries/contact-1',
    })
    fixture.detectChanges()
    expect(
      fixture.nativeElement.querySelector('[data-test="contactCardLinked"]')
    ).not.toBeNull()
    expect(
      fixture.nativeElement.querySelector('[data-test="contactCardInserted"]')
    ).toBeNull()
  })

  it('should mark a contact with a link as inserted when linked contacts are not supported', () => {
    fixture.componentRef.setInput('contact', {
      ...mockContact,
      linkTo: 'local://srv/api/registries/entries/contact-1',
    })
    fixture.componentRef.setInput('linkedContactsSupported', false)
    fixture.detectChanges()
    expect(
      fixture.nativeElement.querySelector('[data-test="contactCardInserted"]')
    ).not.toBeNull()
  })
})
