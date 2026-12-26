import { nxE2EPreset } from '@nx/cypress/plugins/cypress-preset'

import { defineConfig } from 'cypress'

export default defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, { cypressDir: 'cypress' }),
    video: false,
    downloadsFolder: 'cypress/downloads',
    screenshotsFolder: 'cypress/screenshots',
    // Nothing here prevents the display in a frame, so do not rewrite each JavaScript file
    modifyObstructiveCode: false,
    includeShadowDom: true,
    async setupNodeEvents(on) {
      const { reportRetriedTests } =
        await import('../../tools/e2e/retried-tests.js')
      reportRetriedTests(on)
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
    baseUrl: 'http://localhost:5173/',
  },
})
