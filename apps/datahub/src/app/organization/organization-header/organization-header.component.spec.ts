import { signal } from '@angular/core'
import { Location } from '@angular/common'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { Router } from '@angular/router'
import { someOrganizationsFixture } from '@geonetwork-ui/common/fixtures'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { MockComponent } from 'ng-mocks'
import { LoginButtonComponent } from '../../login-button/login-button.component'
import { OrganizationHeaderComponent } from './organization-header.component'

jest.mock('@geonetwork-ui/util/app-config', () => ({
  getThemeConfig: () => ({
    HEADER_BACKGROUND: 'red',
    HEADER_FOREGROUND_COLOR: 'white',
  }),
  getGlobalConfig() {
    return {
      LANGUAGES: ['en', 'es'],
    }
  },
}))

class RouterMock {
  lastSuccessfulNavigation = signal(null)
  navigateByUrl = jest.fn()
}
class LocationMock {
  back = jest.fn()
}

describe('OrganizationHeaderComponent', () => {
  let component: OrganizationHeaderComponent
  let fixture: ComponentFixture<OrganizationHeaderComponent>
  let router: RouterMock
  let location: LocationMock

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        {
          provide: Router,
          useClass: RouterMock,
        },
        {
          provide: Location,
          useClass: LocationMock,
        },
      ],
    })
      .overrideComponent(OrganizationHeaderComponent, {
        remove: { imports: [LoginButtonComponent] },
        add: { imports: [MockComponent(LoginButtonComponent)] },
      })
      .compileComponents()
    router = TestBed.inject(Router) as unknown as RouterMock
    location = TestBed.inject(Location) as unknown as LocationMock
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(OrganizationHeaderComponent)
    component = fixture.componentInstance
    component.organization = someOrganizationsFixture()[0]
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('#back', () => {
    it('should call the back function of Location if previous navigation', () => {
      router.lastSuccessfulNavigation.set({ previousNavigation: {} })
      component.back()
      expect(location.back).toHaveBeenCalled()
    })

    it('should call the navigateByUrl function of Router to /organisations if no previous navigation', () => {
      router.lastSuccessfulNavigation.set({ previousNavigation: null })
      component.back()
      expect(router.navigateByUrl).toHaveBeenCalledWith('/organisations')
    })

    it('should navigate to /organisations if there was no navigation yet', () => {
      router.lastSuccessfulNavigation.set(null)
      component.back()
      expect(router.navigateByUrl).toHaveBeenCalledWith('/organisations')
    })
  })
})
