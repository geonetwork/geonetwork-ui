import { importProvidersFrom } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { AppComponent } from './app.component'
import { StoreModule } from '@ngrx/store'
import { provideGn4, provideRepositoryUrl } from '@geonetwork-ui/api/repository'
import { FeatureSearchModule } from '@geonetwork-ui/feature/search'
import { FeatureRecordModule } from '@geonetwork-ui/feature/record'
import { EffectsModule } from '@ngrx/effects'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        importProvidersFrom([
          StoreModule.forRoot({}),
          FeatureSearchModule,
          FeatureRecordModule,
          EffectsModule.forRoot(),
        ]),
        provideGn4(),
        provideRepositoryUrl(() => 'https://local.dev/api/'),
        provideI18n(),
      ],
    }).compileComponents()
  })

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent)
    const app = fixture.componentInstance
    expect(app).toBeTruthy()
  })

  describe('skip link', () => {
    let main: HTMLElement
    beforeEach(() => {
      main = document.createElement('main')
      main.id = 'main-content'
      main.tabIndex = -1
      document.body.appendChild(main)
    })
    afterEach(() => main.remove())

    it('is the first element of the page and moves the focus to the main content', () => {
      const fixture = TestBed.createComponent(AppComponent)
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
        '[data-test=skipLink]'
      )
      expect(fixture.nativeElement.firstElementChild).toBe(link)
      const event = new MouseEvent('click', { cancelable: true })
      link.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(document.activeElement).toBe(main)
    })
  })
})
