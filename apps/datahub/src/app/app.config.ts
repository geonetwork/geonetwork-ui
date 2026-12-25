import {
  APP_BOOTSTRAP_LISTENER,
  ApplicationConfig,
  ApplicationRef,
  importProvidersFrom,
  inject,
  PLATFORM_ID,
  provideAppInitializer,
  provideNgReflectAttributes,
  provideZoneChangeDetection,
} from '@angular/core'
import { DOCUMENT, isPlatformBrowser } from '@angular/common'
import { TranslateService } from '@ngx-translate/core'
import { environment } from '../environments/environment'
import { TRANSLATE_WITH_OVERRIDES_CONFIG } from '@geonetwork-ui/util/app-config'
import {
  provideRouter,
  TitleStrategy,
  withInMemoryScrolling,
  withPreloading,
  PreloadAllModules,
} from '@angular/router'
import { DatahubTemplatePageTitleStrategy } from './router/datahub-page-title-strategy.service'
import {
  DATAHUB_CONFIG_PROVIDERS,
  DATAHUB_ROUTER_PROVIDERS,
} from './app.providers'
import { FeatureSearchModule } from '@geonetwork-ui/feature/search'
import { FeatureRecordModule } from '@geonetwork-ui/feature/record'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { EffectsModule } from '@ngrx/effects'
import { StoreDevtoolsModule } from '@ngrx/store-devtools'
import { StoreModule } from '@ngrx/store'
import { provideGn4 } from '@geonetwork-ui/api/repository'
import { provideAnimations } from '@angular/platform-browser/animations'
import { HttpRequest } from '@angular/common/http'
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser'

/**
 * Responses that the server passes to the browser in the page, so that the browser
 * shows the record at once instead of loading it again.
 * The server renders the pages as an anonymous user: /me is not passed, and the
 * record page loads the record again once it knows that the user is logged in.
 */
function isTransferableRequest(req: HttpRequest<unknown>): boolean {
  const path = req.url.replace(/^[a-z]+:\/\/[^/]+/i, '')
  return (
    /(^|\/)assets\/i18n\//.test(path) ||
    /\/api\/i18n\/packages\//.test(path) ||
    /\/api\/site\/settings$/.test(path) ||
    /\/api\/sources$/.test(path) ||
    /\/api\/groups$/.test(path) ||
    /\/api\/search\/records\/_search$/.test(path)
  )
}

/**
 * Providers shared by the browser and the server; the application configuration
 * must be loaded before they are used
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // no blocking initial navigation: it contradicts the hydration (NG05001)
    // and blocks the extraction of the routes at build time
    provideRouter(
      [],
      withInMemoryScrolling({ scrollPositionRestoration: 'disabled' }),
      // the pages are loaded on demand; once the first page is shown, the others
      // are fetched in the background (a few kB each) so that navigating does
      // not wait for them
      withPreloading(PreloadAllModules)
    ),
    provideZoneChangeDetection(),
    importProvidersFrom([
      StoreModule.forRoot(
        {},
        {
          runtimeChecks: {
            strictStateImmutability: false,
            strictActionImmutability: false,
          },
        }
      ),
      !environment.production
        ? StoreDevtoolsModule.instrument({ connectInZone: true })
        : [],
      FeatureSearchModule,
      FeatureRecordModule,
      EffectsModule.forRoot(),
    ]),
    provideNgReflectAttributes(),
    {
      provide: TitleStrategy,
      useClass: DatahubTemplatePageTitleStrategy,
    },
    DATAHUB_ROUTER_PROVIDERS,
    DATAHUB_CONFIG_PROVIDERS,
    provideI18n(TRANSLATE_WITH_OVERRIDES_CONFIG),
    // the language of the page, for search engines and screen readers
    provideAppInitializer(() => {
      const document = inject(DOCUMENT)
      inject(TranslateService).onLangChange.subscribe(({ lang }) => {
        document.documentElement.lang = lang
      })
    }),
    // see index.html: clicks made before the app is ready show a loading bar
    {
      provide: APP_BOOTSTRAP_LISTENER,
      multi: true,
      useFactory: () => {
        const appRef = inject(ApplicationRef)
        const document = inject(DOCUMENT)
        const isBrowser = isPlatformBrowser(inject(PLATFORM_ID))
        return () => {
          if (!isBrowser) return
          appRef.whenStable().then(() => {
            document.documentElement.classList.add('datahub-ready')
            document.documentElement.classList.remove('datahub-pending')
          })
        }
      },
    },
    provideGn4(),
    provideAnimations(),
  ],
}

/**
 * Reuse of the pages rendered by the server: always on the server, and in the
 * browser when the page is in the language of the app (see main.ts)
 */
export const hydrationConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(
      withEventReplay(),
      withHttpTransferCacheOptions({
        // GeoNetwork opens a session in each response (Set-Cookie), which
        // Angular does not cache by default
        includeNonCacheableRequests: true,
        // the records are read with POST requests to Elasticsearch
        includePostRequests: true,
        filter: isTransferableRequest,
      })
    ),
  ],
}
