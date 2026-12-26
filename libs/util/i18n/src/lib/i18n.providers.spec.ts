import { TestBed } from '@angular/core/testing'
import {
  TranslateLoader,
  TranslateModuleConfig,
  TranslateService,
} from '@ngx-translate/core'
import { of } from 'rxjs'
import { LANGUAGE_STORAGE_KEY } from './i18n.constants'
import { provideI18n } from './i18n.providers'

const config: TranslateModuleConfig = {
  loader: {
    provide: TranslateLoader,
    useValue: { getTranslation: () => of({}) },
  },
}

describe('provideI18n', () => {
  let translate: TranslateService

  afterEach(() => {
    localStorage.removeItem(LANGUAGE_STORAGE_KEY)
    document.documentElement.setAttribute('lang', 'en')
  })

  describe('in an application', () => {
    beforeEach(() => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr')
      TestBed.configureTestingModule({ providers: [provideI18n(config)] })
      translate = TestBed.inject(TranslateService)
    })
    it('sets the language of the document to the language of the interface', () => {
      expect(translate.getCurrentLang()).toBe('fr')
      expect(document.documentElement.getAttribute('lang')).toBe('fr')
    })
    it('updates the language of the document when the language changes', () => {
      translate.use('de')
      expect(document.documentElement.getAttribute('lang')).toBe('de')
    })
  })

  describe('without local storage (web components)', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideI18n(config, false)],
      })
      translate = TestBed.inject(TranslateService)
    })
    it('leaves the language of the host page alone', () => {
      translate.use('de')
      expect(document.documentElement.getAttribute('lang')).toBe('en')
    })
  })
})
