import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import {
  barbieUserFixture,
  createUserFixture,
} from '@geonetwork-ui/common/fixtures'
import { UserModel } from '@geonetwork-ui/common/domain/model/user/user.model'
import { TranslateModule } from '@ngx-translate/core'
import { UserAccountButtonComponent } from './user-account-button.component'

describe('UserAccountButtonComponent', () => {
  let component: UserAccountButtonComponent
  let fixture: ComponentFixture<UserAccountButtonComponent>

  const getLoginLink = (): HTMLAnchorElement =>
    fixture.nativeElement.querySelector('[data-test=login-button]')
  const getAccountButton = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('[data-test=account-button] button')
  // the panel is rendered in an overlay, outside of the component
  const getPanel = (): HTMLElement =>
    document.querySelector('[data-test=account-panel]')

  function setInputs(user: UserModel | null, showLabel = true) {
    fixture.componentRef.setInput('user', user)
    fixture.componentRef.setInput('loginUrl', 'http://login.org/')
    fixture.componentRef.setInput('showLabel', showLabel)
    fixture.detectChanges()
  }

  function togglePanel() {
    getAccountButton().click()
    fixture.detectChanges()
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserAccountButtonComponent, TranslateModule.forRoot()],
    })
    fixture = TestBed.createComponent(UserAccountButtonComponent)
    component = fixture.componentInstance
  })

  describe('without a user', () => {
    beforeEach(() => {
      setInputs(null)
    })
    it('shows a link to the login page', () => {
      expect(getLoginLink().href).toBe('http://login.org/')
      expect(getLoginLink().textContent).toContain('button.login')
      expect(getAccountButton()).toBeNull()
    })
  })

  describe('with a user', () => {
    beforeEach(() => {
      setInputs(barbieUserFixture())
    })
    it('shows the name of the user and no login link', () => {
      expect(getAccountButton().textContent).toContain('Barbara Roberts')
      expect(getLoginLink()).toBeNull()
      expect(getPanel()).toBeNull()
    })
    it('shows the user information on click', () => {
      togglePanel()
      expect(getPanel().textContent).toContain('Barbara Roberts')
      expect(getPanel().textContent).toContain('barbie@email.org')
      expect(getPanel().textContent).toContain('Barbie Inc.')
    })
    it('closes the panel on a second click', () => {
      togglePanel()
      togglePanel()
      expect(getPanel()).toBeNull()
    })
    it('closes the panel on a click outside', () => {
      togglePanel()
      document.body.click()
      fixture.detectChanges()
      expect(getPanel()).toBeNull()
    })
    it('emits when clicking the logout button', () => {
      const emitted = jest.fn()
      component.logout.subscribe(emitted)
      togglePanel()
      getPanel()
        .querySelector<HTMLButtonElement>('[data-test=logout-button] button')
        .click()
      expect(emitted).toHaveBeenCalledTimes(1)
    })
  })

  describe('with a user without name, email nor organisation', () => {
    beforeEach(() => {
      setInputs(
        createUserFixture({
          username: 'jdoe',
          name: '',
          surname: '',
          email: null,
          organisation: '',
        })
      )
    })
    it('only shows the username', () => {
      togglePanel()
      const lines = Array.from(getPanel().querySelectorAll('p'))
      expect(lines.map((line) => line.textContent)).toEqual(['jdoe'])
    })
  })

  describe('without label', () => {
    it.each([
      ['anonymous', null, 'button.login'],
      ['authenticated', barbieUserFixture(), 'Barbara Roberts'],
    ])('keeps the label for screen readers (%s)', (_, user, label) => {
      setInputs(user, false)
      const labelElement = fixture.debugElement.query(By.css('.sr-only'))
      expect(labelElement.nativeElement.textContent).toBe(label)
    })
  })
})
