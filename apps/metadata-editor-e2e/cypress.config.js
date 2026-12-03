import { defineConfig } from 'cypress'
import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset'
import { configureCommonPlugins } from '../../tools/e2e/plugins.js'
import { cypressBrowserPermissionsPlugin } from 'cypress-browser-permissions'
import { fileURLToPath } from 'url'

const preset = nxE2EPreset(fileURLToPath(import.meta.url), {
  webServerCommands: {
    default: 'nx run metadata-editor:serve:development',
    production: 'nx run metadata-editor:serve:production',
  },
})

export default defineConfig({
  e2e: {
    ...preset,
    baseUrl: 'http://localhost:4200',
    video: false,
    keystrokeDelay: 10,
    downloadsFolder: 'cypress/downloads',
    screenshotsFolder: 'cypress/screenshots',
    async setupNodeEvents(on, config) {
      cypressBrowserPermissionsPlugin(on, config)
      configureCommonPlugins(on, config)
      return preset.setupNodeEvents(on, config)
    },
    numTestsKeptInMemory: 10,
    retries: process.env.CI
      ? {
          experimentalStrategy: 'detect-flake-and-pass-on-threshold',
          experimentalOptions: {
            maxRetries: 4,
            passesRequired: 1,
          },
          openMode: true,
          runMode: true,
        }
      : undefined,
    // Please ensure you use `cy.origin()` when navigating between domains and remove this option.
    // See https://docs.cypress.io/app/references/migration-guide#Changes-to-cyorigin
    injectDocumentDomain: true,
  },
})
