import {
  EnvironmentProviders,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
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
} from '@angular/common/http'
import { I18nInterceptor } from './i18n.interceptor'
import { firstValueFrom } from 'rxjs'

export const INITIAL_TRANSLATIONS_READY = new InjectionToken<Promise<void>>(
  'Initial translations ready',
  { factory: () => Promise.resolve() }
)

async function loadInitialTranslations() {
  const translate = inject(TranslateService)
  const fallback = firstValueFrom(translate.setFallbackLang(DEFAULT_LANG))
  let storageLang = null
  try {
    storageLang = localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch (error) {
    console.warn(error)
  }
  const selected = firstValueFrom(
    translate.use(storageLang || translate.getBrowserLang() || DEFAULT_LANG)
  )
  await Promise.allSettled([fallback, selected])
}

export function provideI18n(
  config?: TranslateModuleConfig,
  useLocalStorage = true
): EnvironmentProviders {
  // fallback to default config
  let usedConfig = config ?? TRANSLATE_DEFAULT_CONFIG
  // if the URL contains ?debugTranslations=true, show translations keys in the UI
  if (
    new URL(window.location.toString()).searchParams.get(
      'debugTranslations'
    ) === 'true'
  ) {
    usedConfig = TRANSLATE_DEBUG_CONFIG
  }

  const providers: (EnvironmentProviders | Provider)[] = [
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: I18nInterceptor, multi: true },
    provideTranslateService(usedConfig),
  ]
  if (useLocalStorage) {
    providers.push(
      {
        provide: INITIAL_TRANSLATIONS_READY,
        useFactory: loadInitialTranslations,
      },
      provideAppInitializer(() => {
        // Start loading the dictionaries without delaying application bootstrap.
        void inject(INITIAL_TRANSLATIONS_READY)
      })
    )
  }

  return makeEnvironmentProviders(providers)
}
