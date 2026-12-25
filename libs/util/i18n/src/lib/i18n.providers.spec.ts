import { ApplicationInitStatus, PLATFORM_ID, REQUEST } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { TranslateService } from '@ngx-translate/core'
import {
  getClientLanguage,
  persistLanguage,
  provideI18n,
} from './i18n.providers'
import { LANGUAGE_STORAGE_KEY } from './i18n.constants'

function clearLanguageCookie() {
  document.cookie = `${LANGUAGE_STORAGE_KEY}=; path=/; max-age=0`
}

async function initLanguage(providers: unknown[] = []): Promise<string> {
  const use = jest.spyOn(TranslateService.prototype, 'use')
  TestBed.configureTestingModule({
    providers: [provideI18n(), provideHttpClientTesting(), ...providers],
  })
  await TestBed.inject(ApplicationInitStatus).donePromise
  return use.mock.calls[0][0]
}

describe('i18n providers', () => {
  beforeEach(() => {
    localStorage.clear()
    clearLanguageCookie()
  })
  afterEach(() => jest.restoreAllMocks())

  describe('persistLanguage', () => {
    it('stores the language in the local storage and in a cookie', () => {
      persistLanguage('de')
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('de')
      expect(document.cookie).toContain(`${LANGUAGE_STORAGE_KEY}=de`)
    })
  })

  describe('getClientLanguage', () => {
    it('gives the language chosen by the user', () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'de')
      expect(getClientLanguage()).toBe('de')
    })
    it('otherwise gives the language of the browser', () => {
      jest.spyOn(TranslateService, 'getBrowserLang').mockReturnValue('nl')
      expect(getClientLanguage()).toBe('nl')
    })
  })

  describe('in the browser', () => {
    it('uses the language of the local storage, and puts it in the cookie', async () => {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'it')
      expect(await initLanguage()).toBe('it')
      expect(document.cookie).toContain(`${LANGUAGE_STORAGE_KEY}=it`)
    })
  })

  describe('on a server', () => {
    const serverProviders = (headers: Record<string, string>) => [
      { provide: PLATFORM_ID, useValue: 'server' },
      {
        provide: REQUEST,
        // the test environment has no Request class: only the headers are read
        useValue: {
          headers: { get: (name: string) => headers[name] ?? null },
        },
      },
    ]
    it('uses the language chosen by the user (cookie)', async () => {
      const lang = await initLanguage(
        serverProviders({
          cookie: `JSESSIONID=abc; ${LANGUAGE_STORAGE_KEY}=de`,
          'accept-language': 'fr-FR,fr;q=0.9',
        })
      )
      expect(lang).toBe('de')
    })
    it('otherwise uses the first language asked by the browser', async () => {
      const lang = await initLanguage(
        serverProviders({ 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.8' })
      )
      expect(lang).toBe('fr')
    })
    it('ignores an invalid cookie value', async () => {
      const lang = await initLanguage(
        serverProviders({
          cookie: `${LANGUAGE_STORAGE_KEY}=..%2Fetc`,
          'accept-language': 'nl',
        })
      )
      expect(lang).toBe('nl')
    })
    it('otherwise uses the default language', async () => {
      expect(await initLanguage(serverProviders({}))).toBe('en')
    })
  })
})
