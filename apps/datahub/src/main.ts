import { enableProdMode, mergeApplicationConfig } from '@angular/core'
import { environment } from './environments/environment'
import { getGlobalConfig, loadAppConfig } from '@geonetwork-ui/util/app-config'
import { enableFallbackWithoutWorker } from '@camptocamp/ogc-client'
import { bootstrapApplication } from '@angular/platform-browser'
import { AppComponent } from './app/app.component'
import { appConfig, hydrationConfig } from './app/app.config'
import { getClientLanguage } from '@geonetwork-ui/util/i18n'

if (environment.production) {
  enableProdMode()
}

loadAppConfig().then(() => {
  if (getGlobalConfig().PROXY_PATH) {
    // disable worker in ogc-client to allow using a proxy with a Referer check
    enableFallbackWithoutWorker()
  }

  // a page rendered by the server in another language than the one of the app
  // (chosen before the server could know it) is rendered again instead of
  // reused: the `translate` directive takes its key from the rendered text.
  // Without a page from the server, the language of index.html does not matter
  const pageLang = document.documentElement.lang
  const config =
    pageLang === getClientLanguage()
      ? mergeApplicationConfig(appConfig, hydrationConfig)
      : appConfig

  bootstrapApplication(AppComponent, config).catch((err) => console.error(err))
})
