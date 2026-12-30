import { _reset, loadAppConfig } from '../app-config'
import { appConfigWithTranslationFixture } from '../fixtures'
import fetchMock from '@fetch-mock/jest'
import { firstValueFrom } from 'rxjs'
import { EmbeddedWithOverridesTranslateLoader } from './embedded-with-overrides.translate.loader'

jest.mock(
  '../../../../../../translations/fr.json',
  () => ({
    'first.label': '',
    'second.label': 'Deuxième libellé.',
  }),
  { virtual: true }
)

describe('EmbeddedWithOverridesTranslateLoader', () => {
  let loader: EmbeddedWithOverridesTranslateLoader

  beforeEach(() => {
    _reset()
    fetchMock.mockReset()
    loader = new EmbeddedWithOverridesTranslateLoader()
  })

  it('only returns the embedded translations if no config was loaded', async () => {
    expect(await firstValueFrom(loader.getTranslation('fr'))).toEqual({
      'second.label': 'Deuxième libellé.',
    })
  })

  it('includes the custom translations once the config is loaded', async () => {
    fetchMock.get('end:default.toml', () => appConfigWithTranslationFixture())
    await loadAppConfig()
    expect(await firstValueFrom(loader.getTranslation('fr_FR'))).toEqual({
      'second.label': 'Deuxième libellé.',
      'my.sample.text': 'Un bon exemple de texte.',
      'my.quoted.text': 'du texte entre guillements.',
    })
  })
})
