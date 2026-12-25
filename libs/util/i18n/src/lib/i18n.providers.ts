import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  PLATFORM_ID,
  REQUEST,
  provideAppInitializer,
  Provider,
} from '@angular/core'
import {
  provideTranslateService,
  TranslateModuleConfig,
  TranslateService,
} from '@ngx-translate/core'
import {
  DEFAULT_LANG,
  LANGUAGE_STORAGE_KEY,
  TRANSLATE_DEBUG_CONFIG,
  TRANSLATE_DEFAULT_CONFIG,
} from './i18n.constants'
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http'
import { I18nInterceptor } from './i18n.interceptor'
import { isPlatformBrowser } from '@angular/common'

const LANGUAGE_PATTERN = /^[a-z]{2,3}$/

/**
 * Remembers the language chosen by the user: in the local storage for the
 * browser, and in a cookie of the same name for a server rendering the pages
 */
export function persistLanguage(lang: string) {
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
  writeLanguageCookie(lang)
}

function writeLanguageCookie(lang: string) {
  document.cookie = `${LANGUAGE_STORAGE_KEY}=${encodeURIComponent(lang)}; path=/; max-age=31536000; samesite=lax`
}

/**
 * Language of a request to a server rendering the pages: the language chosen
 * by the user (cookie), otherwise the first one asked by the browser, as
 * `getBrowserLang()` does in the browser
 */
function getRequestLanguage(headers?: Headers): string | null {
  const cookieLang = headers
    ?.get('cookie')
    ?.split(';')
    .map((cookie) => cookie.trim().split('='))
    .find(([name]) => name === LANGUAGE_STORAGE_KEY)?.[1]
  const acceptLang = headers
    ?.get('accept-language')
    ?.split(',')[0]
    .split(/[-_;]/)[0]
    .trim()
    .toLowerCase()
  return (
    [cookieLang, acceptLang].find((lang) =>
      LANGUAGE_PATTERN.test(lang ?? '')
    ) ?? null
  )
}

function readStoredLanguage(): string | null {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch (error) {
    console.warn(error)
    return null
  }
}

/**
 * Language of the app in a browser: the language chosen by the user, otherwise
 * the first one of the browser
 */
export function getClientLanguage(): string {
  return (
    readStoredLanguage() || TranslateService.getBrowserLang() || DEFAULT_LANG
  )
}

function i18nInitializerFromLocalStorageFactory() {
  const translate = inject(TranslateService)
  translate.setFallbackLang(DEFAULT_LANG)
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    const headers = inject(REQUEST, { optional: true })?.headers
    translate.use(getRequestLanguage(headers) || DEFAULT_LANG)
    return
  }
  // a language chosen before the cookie existed: the next pages rendered by a
  // server will use it too
  const storageLang = readStoredLanguage()
  if (storageLang) writeLanguageCookie(storageLang)
  translate.use(getClientLanguage())
}

export function provideI18n(
  config?: TranslateModuleConfig,
  useLocalStorage = true
): EnvironmentProviders {
  // fallback to default config
  let usedConfig = config ?? TRANSLATE_DEFAULT_CONFIG
  // if the URL contains ?debugTranslations=true, show translations keys in the UI
  if (
    typeof window !== 'undefined' &&
    new URL(window.location.toString()).searchParams.get(
      'debugTranslations'
    ) === 'true'
  ) {
    usedConfig = TRANSLATE_DEBUG_CONFIG
  }

  const providers: (EnvironmentProviders | Provider)[] = [
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: I18nInterceptor, multi: true },
    provideTranslateService(usedConfig),
  ]
  if (useLocalStorage) {
    providers.push(
      provideAppInitializer(i18nInitializerFromLocalStorageFactory)
    )
  }

  return makeEnvironmentProviders(providers)
}
