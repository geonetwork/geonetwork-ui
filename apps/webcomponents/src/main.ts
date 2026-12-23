import { enableProdMode, provideZoneChangeDetection } from '@angular/core'
import { platformBrowser } from '@angular/platform-browser'
import { WebcomponentsModule } from './app/webcomponents.module'

enableProdMode()

platformBrowser()
  .bootstrapModule(WebcomponentsModule, {
    applicationProviders: [provideZoneChangeDetection()],
  })
  .catch((err) => console.error(err))
