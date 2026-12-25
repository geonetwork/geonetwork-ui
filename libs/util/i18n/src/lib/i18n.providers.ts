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

function i18nInitializerFromLocalStorageFactory() {
  const translate = inject(TranslateService)
  translate.setFallbackLang(DEFAULT_LANG)
  let storageLang = null
  // no local storage on the server: the first language asked by the browser is
  // used, as `getBrowserLang()` would do in the browser
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    const acceptLanguage = inject(REQUEST, { optional: true })?.headers.get(
      'accept-language'
    )
    const requestLang = acceptLanguage
      ?.split(',')[0]
      .split(/[-_;]/)[0]
      .trim()
      .toLowerCase()
    translate.use(requestLang || DEFAULT_LANG)
    return
  }
  try {
    storageLang = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch (error) {
    console.warn(error)
  }
  translate.use(storageLang || translate.getBrowserLang() || DEFAULT_LANG)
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
