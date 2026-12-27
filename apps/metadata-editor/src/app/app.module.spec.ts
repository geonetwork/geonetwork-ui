import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import {
  appConfigWithTranslationFixture,
  loadAppConfig,
} from '@geonetwork-ui/util/app-config'
import { TranslateLoader } from '@ngx-translate/core'
import fetchMock from '@fetch-mock/jest'
import { AppModule } from './app.module'

describe('AppModule', () => {
  beforeEach(async () => {
    fetchMock.mockReset()
    fetchMock.get('end:default.toml', () => appConfigWithTranslationFixture())
    await loadAppConfig()
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [provideHttpClientTesting()],
    })
  })

  it('applies the translations defined in the app configuration', () => {
    const loader = TestBed.inject(TranslateLoader)
    let translations: Record<string, unknown>
    loader
      .getTranslation('fr')
      .subscribe((result) => (translations = result as typeof translations))
    TestBed.inject(HttpTestingController)
      .match('./assets/i18n/fr.json')
      .forEach((req) =>
        req.flush({ 'my.sample.text': 'Texte par défaut', other: 'Autre' })
      )
    expect(translations).toMatchObject({
      'my.sample.text': 'Un bon exemple de texte.',
      other: 'Autre',
    })
  })
})
