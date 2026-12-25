import '../../../../tools/e2e/step'
import { blockExternalRequests } from '../../../../tools/e2e/network'
import { VIEWPORT_SIZE } from '../../../../tools/e2e/settings.js'

beforeEach(() => {
  blockExternalRequests()

  cy.viewport(VIEWPORT_SIZE[0], VIEWPORT_SIZE[1])
})
