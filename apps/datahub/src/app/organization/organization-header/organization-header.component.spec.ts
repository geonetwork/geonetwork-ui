import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RouterFacade } from '@geonetwork-ui/feature/router'
import { someOrganizationsFixture } from '@geonetwork-ui/common/fixtures'
import { provideI18n } from '@geonetwork-ui/util/i18n'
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

class RouterFacadeMock {
  back = jest.fn()
}

describe('OrganizationHeaderComponent', () => {
  let component: OrganizationHeaderComponent
  let fixture: ComponentFixture<OrganizationHeaderComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideI18n(),
        {
          provide: RouterFacade,
          useClass: RouterFacadeMock,
        },
      ],
    }).compileComponents()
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
    it('should go back, or to the organizations if this is the first page', () => {
      component.back()
      expect(TestBed.inject(RouterFacade).back).toHaveBeenCalledWith(
        '/organisations'
      )
    })
  })
})
