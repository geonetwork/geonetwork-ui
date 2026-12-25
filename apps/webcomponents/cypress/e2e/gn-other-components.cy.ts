import { stubInseeServices } from '../../../../tools/e2e/stubs'
import { defineLocalRedirections } from '../support/local-url-redirects'

beforeEach(() => {
  defineLocalRedirections()
})

it('gn-results-list', () => {
  cy.visit('/webcomponents/gn-results-list.html')
  cy.get('gn-ui-record-preview-row').should('have.length', 5)

  cy.step('should open the datahub on click')
  cy.window().then((win) => cy.stub(win, 'open').as('open').returns(win))
  cy.get('gn-ui-record-preview-row').first().find('a').first().click()
  cy.get('@open')
    .its('firstCall.args.0')
    .should('include', 'https://www.geo2france.fr/datahub/dataset/')

  cy.step('should show more results')
  cy.get('[data-cy="addMoreBtn"]').click()
  cy.get('gn-ui-record-preview-row').should('have.length', 10)
})

it('gn-figure-datasets', () => {
  cy.visit('/webcomponents/gn-figure-datasets.html')
  cy.get('gn-ui-figure').should('contain.text', '33').and('contain', 'record')
})

it('gn-map-viewer', () => {
  cy.visit('/webcomponents/gn-map-viewer.html')
  cy.get('gn-ui-map-container canvas').should('be.visible')
  cy.get('gn-ui-layers-panel').should('be.visible')

  cy.step('should list the layers of the catalog')
  cy.get('gn-ui-expandable-panel-button button').first().click()
  cy.get('gn-ui-add-layer-from-catalog gn-ui-add-layer-record-preview').should(
    'have.length.gt',
    0
  )
})

it('web component embedder', () => {
  stubInseeServices()
  cy.readFile('../../tools/webcomponent/wc-embedder.html').then((body) =>
    cy.intercept('/wc-embedder.html*', {
      headers: { 'content-type': 'text/html' },
      body,
    })
  )
  // use the local version of the web components
  cy.readFile('../../dist/gn-wc.js', { log: false }).then((body) =>
    cy
      .intercept('https://cdn.jsdelivr.net/gh/geonetwork/**/gn-wc.js', {
        headers: { 'content-type': 'text/javascript' },
        body,
      })
      .as('loadWebComponents')
  )

  const permalink = new URLSearchParams([
    ['v', 'main'],
    ['e', 'gn-dataset-view-table'],
    ['a', 'api-url=https://www.geo2france.fr/geonetwork/srv/api'],
    ['a', 'dataset-id=04bcec79-5b25-4b16-b635-73115f7456e4'],
    ['a', 'primary-color=#0f4395'],
  ])
  cy.visit(`/wc-embedder.html?${permalink}`)
  cy.wait('@loadWebComponents')
    .its('request.url')
    .should('include', 'geonetwork-ui@wc-dist-main')
  cy.get('gn-ui-data-table tbody tr').should('have.length', 10)
})
