import { provideZoneChangeDetection } from '@angular/core'
import { platformBrowser } from '@angular/platform-browser'
import { loadAppConfig } from '@geonetwork-ui/util/app-config'
import { AppModule } from './app/app.module'

loadAppConfig().then(() => {
  platformBrowser()
    .bootstrapModule(AppModule, {
      applicationProviders: [provideZoneChangeDetection()],
    })
    .catch((err) => console.error(err))
})
