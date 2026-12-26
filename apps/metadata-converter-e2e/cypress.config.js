import { defineConfig } from 'cypress'
import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset'
import { fileURLToPath } from 'url'
import { configureCommonPlugins } from '../../tools/e2e/plugins.js'

const preset = nxE2EPreset(fileURLToPath(import.meta.url), {
  webServerCommands: {
    default: 'nx run metadata-converter:serve:development',
    production: 'nx run metadata-converter:serve:production',
  },
})

export default defineConfig({
  e2e: {
    ...preset,
    baseUrl: 'http://localhost:4200',
    video: false,
    downloadsFolder: 'cypress/downloads',
    screenshotsFolder: 'cypress/screenshots',
    // Nothing here prevents the display in a frame, so do not rewrite each JavaScript file
    modifyObstructiveCode: false,
    async setupNodeEvents(on, config) {
      configureCommonPlugins(on, config)
      return preset.setupNodeEvents(on, config)
    },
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
