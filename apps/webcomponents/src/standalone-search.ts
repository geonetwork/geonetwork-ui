import { StandaloneSearchModule } from './app/standalone-search.module'
import { enableProdMode, provideZoneChangeDetection } from '@angular/core'
import { platformBrowser } from '@angular/platform-browser'

enableProdMode()

platformBrowser()
  .bootstrapModule(StandaloneSearchModule, {
    applicationProviders: [provideZoneChangeDetection()],
  })
  .catch((err) => console.error(err))
