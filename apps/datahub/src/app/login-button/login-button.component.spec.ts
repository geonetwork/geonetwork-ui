import { AsyncPipe } from '@angular/common'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { NavigationEnd, Router } from '@angular/router'
import { AuthService } from '@geonetwork-ui/api/repository'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { barbieUserFixture } from '@geonetwork-ui/common/fixtures'
import { UserAccountButtonComponent } from '@geonetwork-ui/ui/elements'
import { MockBuilder } from 'ng-mocks'
import { BehaviorSubject, Observable, of, Subject } from 'rxjs'
import { LoginButtonComponent } from './login-button.component'

let showLoginButton: boolean
let isMobile$: BehaviorSubject<boolean>

jest.mock('@geonetwork-ui/util/app-config', () => ({
  getGlobalConfig: () => ({ SHOW_LOGIN_BUTTON: showLoginButton }),
}))
jest.mock('@geonetwork-ui/util/shared', () => ({
  ...jest.requireActual('@geonetwork-ui/util/shared'),
  getIsMobile: () => isMobile$,
}))

class PlatformServiceMock {
  supportsAuthentication = jest.fn(() => true)
  isAnonymous = jest.fn((): Observable<boolean> => of(true))
  getMe = jest.fn(() => of(barbieUserFixture()))
}
class AuthServiceMock {
  loginUrl = 'http://login.org/?redirect=first'
  logoutUrl = 'http://logout.org/'
}
class RouterMock {
  events = new Subject()
}

describe('LoginButtonComponent', () => {
  let fixture: ComponentFixture<LoginButtonComponent>
  let platformService: PlatformServiceMock

  const getAccountButton = (): UserAccountButtonComponent =>
    fixture.debugElement.query(By.directive(UserAccountButtonComponent))
      ?.componentInstance

  function createComponent() {
    fixture = TestBed.createComponent(LoginButtonComponent)
    fixture.detectChanges()
  }

  beforeEach(() => MockBuilder(LoginButtonComponent).keep(AsyncPipe))

  beforeEach(() => {
    showLoginButton = true
    isMobile$ = new BehaviorSubject(false)
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformServiceInterface, useClass: PlatformServiceMock },
        { provide: AuthService, useClass: AuthServiceMock },
        { provide: Router, useClass: RouterMock },
      ],
    })
    platformService = TestBed.inject(
      PlatformServiceInterface
    ) as unknown as PlatformServiceMock
  })

  describe('when not enabled in the configuration', () => {
    it('shows nothing', () => {
      showLoginButton = undefined
      createComponent()
      expect(getAccountButton()).toBeUndefined()
    })
  })

  describe('when the platform does not support authentication', () => {
    it('shows nothing', () => {
      platformService.supportsAuthentication.mockReturnValue(false)
      createComponent()
      expect(getAccountButton()).toBeUndefined()
    })
  })

  describe('when the session is not known yet', () => {
    it('shows nothing', () => {
      platformService.isAnonymous.mockReturnValue(new Subject<boolean>())
      createComponent()
      expect(getAccountButton()).toBeUndefined()
    })
  })

  describe('when anonymous', () => {
    beforeEach(() => {
      createComponent()
    })
    it('gives the login URL and no user', () => {
      expect(getAccountButton().user).toBeNull()
      expect(getAccountButton().loginUrl).toBe(
        'http://login.org/?redirect=first'
      )
    })
    it('updates the login URL after a navigation', () => {
      const authService = TestBed.inject(
        AuthService
      ) as unknown as AuthServiceMock
      authService.loginUrl = 'http://login.org/?redirect=second'
      const router = TestBed.inject(Router) as unknown as RouterMock
      router.events.next(new NavigationEnd(1, '/second', '/second'))
      fixture.detectChanges()
      expect(getAccountButton().loginUrl).toBe(
        'http://login.org/?redirect=second'
      )
    })
  })

  describe('when authenticated', () => {
    beforeEach(() => {
      // never resolves: jsdom does not support the navigation that follows
      window.fetch = jest.fn(() => new Promise<Response>(() => undefined))
      platformService.isAnonymous.mockReturnValue(of(false))
      createComponent()
    })
    it('gives the current user', () => {
      expect(getAccountButton().user).toEqual(barbieUserFixture())
    })
    it('calls the logout URL on logout', () => {
      getAccountButton().logout.emit()
      expect(window.fetch).toHaveBeenCalledWith('http://logout.org/', {
        mode: 'no-cors',
        credentials: 'include',
      })
    })
  })

  describe('label', () => {
    beforeEach(() => {
      createComponent()
    })
    it('is shown by default', () => {
      expect(getAccountButton().showLabel).toBe(true)
    })
    it('is hidden on mobile', () => {
      isMobile$.next(true)
      fixture.detectChanges()
      expect(getAccountButton().showLabel).toBe(false)
    })
    it('is hidden when asked to', () => {
      fixture.componentRef.setInput('showLabel', false)
      fixture.detectChanges()
      expect(getAccountButton().showLabel).toBe(false)
    })
  })
})
