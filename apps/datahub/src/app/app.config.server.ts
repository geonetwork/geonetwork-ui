import {
  ApplicationConfig,
  inject,
  mergeApplicationConfig,
  provideAppInitializer,
} from '@angular/core'
import { PlatformLocation } from '@angular/common'
import { setServerBaseUrl } from '@geonetwork-ui/api/metadata-converter'
import { provideServerRendering, withRoutes } from '@angular/ssr'
import { FetchBackend, HttpBackend } from '@angular/common/http'
import { appConfig, hydrationConfig } from './app.config'
import { serverRoutes } from './app.routes.server'
import { InternalApiUrlBackend } from './server/internal-api-url.backend'

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // `provideI18n` asks for XHR, deprecated on the server and blind to the
    // assets served from memory during the build: use fetch instead
    FetchBackend,
    InternalApiUrlBackend,
    { provide: HttpBackend, useExisting: InternalApiUrlBackend },
    // relative URLs of the records are resolved against the page, as in the browser;
    // the variable is global: renders of different hosts at the same time would mix
    provideAppInitializer(() =>
      setServerBaseUrl(inject(PlatformLocation).href)
    ),
  ],
}

export const config = mergeApplicationConfig(
  appConfig,
  hydrationConfig,
  serverConfig
)
