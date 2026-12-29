import { Overlay, OverlayContainer } from '@angular/cdk/overlay'
import { AsyncPipe } from '@angular/common'
import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { Router } from '@angular/router'
import { _reset } from '@geonetwork-ui/util/app-config'
import { TranslatePipe, TranslateService } from '@ngx-translate/core'
import fetchMock from '@fetch-mock/jest'
import { StandaloneSearchModule } from '../../standalone-search.module'
import { WebcomponentOverlayContainer } from '../../webcomponent-overlay-container'
import { GnDatahubComponent } from './gn-datahub.component'

const CONFIG = `
[global]
geonetwork4_api_url = "/geonetwork/srv/api"
[theme]
primary_color = "#c82850"
secondary_color = "#001638"
main_color = "#555"
background_color = "#fdfbff"
[translations.en]
datahub.header.myfavorites = "My custom favorites"
my.english.only.label = "Only in English"
[translations.fr]
datahub.header.myfavorites = "Mes favoris personnalisés"
[translations.de]
datahub.header.myfavorites = "Eigene Favoriten"
`

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'datahub-root',
  template: `<p>{{ 'datahub.header.myfavorites' | translate }}</p>
    <p>{{ 'my.english.only.label' | translate }}</p>`,
  imports: [TranslatePipe],
})
class MockDatahubRootComponent {}

describe('GnDatahubComponent', () => {
  let fixture: ComponentFixture<GnDatahubComponent>

  const getLabels = () =>
    Array.from<HTMLElement>(
      fixture.nativeElement.shadowRoot.querySelectorAll('datahub-root p')
    ).map((element) => element.textContent)

  beforeEach(async () => {
    _reset()
    fetchMock.mockReset()
    fetchMock.get('end:config.toml', () => CONFIG)
    TestBed.configureTestingModule({
      imports: [GnDatahubComponent, StandaloneSearchModule],
      providers: [
        { provide: Router, useValue: { initialNavigation: jest.fn() } },
      ],
    }).overrideComponent(GnDatahubComponent, {
      set: {
        imports: [MockDatahubRootComponent, AsyncPipe],
        providers: [
          Overlay,
          { provide: OverlayContainer, useClass: WebcomponentOverlayContainer },
        ],
      },
    })
    fixture = TestBed.createComponent(GnDatahubComponent)
    // not implemented in jsdom
    fixture.nativeElement.shadowRoot.styleSheets = []
    fixture.componentRef.setInput('configUrl', 'config.toml')
    fixture.componentRef.setInput('textLanguage', 'fr')
    fixture.detectChanges()
    await fixture.componentInstance.configReady$
    await fixture.whenStable()
    fixture.detectChanges()
  })

  afterEach(() => {
    delete window['GNUI']
  })

  it('applies the custom translations of the config to the current and fallback languages', () => {
    expect(getLabels()).toEqual([
      'Mes favoris personnalisés',
      'Only in English',
    ])
  })

  it('applies the custom translations after a language change', () => {
    fixture.componentRef.setInput('textLanguage', 'de')
    fixture.detectChanges()
    expect(getLabels()).toEqual(['Eigene Favoriten', 'Only in English'])
  })

  it('keeps the embedded translations', () => {
    expect(
      TestBed.inject(TranslateService).instant('datahub.header.lastRecords')
    ).toBe('Les plus récentes')
  })
})
