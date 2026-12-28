import { AuthService, LOGIN_URL } from './auth.service'
import { TestBed } from '@angular/core/testing'
import { TranslateService } from '@ngx-translate/core'
import { HttpClientTestingModule } from '@angular/common/http/testing'
import { MockProvider } from 'ng-mocks'
import { Location } from '@angular/common'

let loginUrlTokenMock
const translateServiceMock = {
  getCurrentLang() {
    return 'fr'
  },
}

let mockAppBaseHref
let mockLocationPath

describe('AuthService', () => {
  let service: AuthService
  beforeEach(() => {
    mockAppBaseHref = ''
    mockLocationPath = '/'

    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOGIN_URL,
          useFactory: () => loginUrlTokenMock,
        },
        {
          provide: TranslateService,
          useValue: translateServiceMock,
        },
        MockProvider(Location, {
          prepareExternalUrl: (url: string) => `${mockAppBaseHref}${url}`,
          path: () => mockLocationPath,
        }),
      ],
      imports: [HttpClientTestingModule],
    })
  })

  it('should be created', () => {
    service = TestBed.inject(AuthService)
    expect(service).toBeTruthy()
  })

  describe('login URL (default)', () => {
    beforeEach(() => {
      loginUrlTokenMock = undefined
      service = TestBed.inject(AuthService)
    })
    it('should construct a localised GN login URL by default', () => {
      expect(service.loginUrl).toEqual(
        '/geonetwork/srv/fre/catalog.signin?redirect=http%3A%2F%2Flocalhost%2F'
      )
    })
  })
  describe('login URL (default) from a page with query params', () => {
    beforeEach(() => {
      mockAppBaseHref = '/datahub'
      mockLocationPath = '/search?q=bike&publisher=Abcd'
      loginUrlTokenMock = undefined
      service = TestBed.inject(AuthService)
    })
    it('should let the login page read the whole current URL', () => {
      const loginUrl = new URL(service.loginUrl, 'http://localhost')
      expect(loginUrl.searchParams.get('redirect')).toEqual(
        'http://localhost/datahub/search?q=bike&publisher=Abcd'
      )
    })
  })
  describe('login URL from config (with lang2 code)', () => {
    beforeEach(() => {
      loginUrlTokenMock = '${lang2}/cas/login?service=${current_url}'
      service = TestBed.inject(AuthService)
    })
    it('should construct a login URL based on the injected value', () => {
      expect(service.loginUrl).toEqual(
        'fr/cas/login?service=http%3A%2F%2Flocalhost%2F'
      )
    })
  })
  describe('login URL from config (starting with current url)', () => {
    beforeEach(() => {
      loginUrlTokenMock = '${current_url}?login'
      service = TestBed.inject(AuthService)
    })
    it('should construct a login URL based on the injected value', () => {
      expect(service.loginUrl).toEqual('http://localhost/?login')
    })
  })
  describe('login URL from config (with current_path)', () => {
    beforeEach(() => {
      mockAppBaseHref = '/datahub'
      mockLocationPath = '/?org=Abcd&keywords=bla;bla&location'
      loginUrlTokenMock =
        '/geonetwork/srv/fre/catalog.signin?redirect=${current_path}'
      service = TestBed.inject(AuthService)
    })
    it('should construct a login URL based on the injected value', () => {
      expect(service.loginUrl).toEqual(
        '/geonetwork/srv/fre/catalog.signin?redirect=%2Fdatahub%2F%3Forg%3DAbcd%26keywords%3Dbla%3Bbla%26location'
      )
    })
  })
  describe('login URL from config (special georchestra case, appending a query param with existing query params)', () => {
    beforeEach(() => {
      mockAppBaseHref = '/datahub'
      mockLocationPath = '/?org=Abcd&keywords=bla;bla&location'
      loginUrlTokenMock = '${current_url}?login&something=else'
      service = TestBed.inject(AuthService)
    })
    it('should construct a login URL based on the injected value', () => {
      expect(service.loginUrl).toEqual(
        'http://localhost/datahub/?org=Abcd&keywords=bla;bla&location&login&something=else'
      )
    })
  })

  describe('Logout', () => {
    beforeEach(() => {
      service = TestBed.inject(AuthService)
    })
    it('should return the logout url', () => {
      expect(service.logoutUrl).toEqual('/geonetwork/signout')
    })
  })
  describe('Settings', () => {
    beforeEach(() => {
      service = TestBed.inject(AuthService)
    })
    it('should return the logout url', () => {
      expect(service.settingsUrl).toEqual(
        '/geonetwork/srv/fre/admin.console#/organization/users?userOrGroup='
      )
    })
  })
})
