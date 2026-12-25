import { stubInseeServices } from '../../../../tools/e2e/stubs'
import { defineLocalRedirections } from '../support/local-url-redirects'

beforeEach(() => {
  defineLocalRedirections()
  stubInseeServices()
})

it('gn-dataset-view-map', () => {
  cy.visit('/webcomponents/gn-dataset-view-map.html')

  // should display the map and the legend
  cy.get('gn-ui-map-container').should('be.visible')
  cy.get('gn-ui-map-legend').should('be.visible')
  cy.screenshot({ capture: 'fullPage' })

  // should open a popup on layer click
  cy.get('canvas').click()
  cy.get('gn-ui-feature-detail')
    .should('be.visible')
    .and('contain.text', 'N15020E19137')
  cy.screenshot({ capture: 'fullPage' })
})
