import { enableProdMode } from '@angular/core'
import { environment } from './environments/environment'
import { getGlobalConfig, loadAppConfig } from '@geonetwork-ui/util/app-config'
import { enableFallbackWithoutWorker } from '@camptocamp/ogc-client'
import { bootstrapApplication } from '@angular/platform-browser'
import { AppComponent } from './app/app.component'
import { appConfig } from './app/app.config'

if (environment.production) {
  enableProdMode()
}

loadAppConfig().then(() => {
  if (getGlobalConfig().PROXY_PATH) {
    // disable worker in ogc-client to allow using a proxy with a Referer check
    enableFallbackWithoutWorker()
  }

  bootstrapApplication(AppComponent, appConfig).catch((err) =>
    console.error(err)
  )
})
