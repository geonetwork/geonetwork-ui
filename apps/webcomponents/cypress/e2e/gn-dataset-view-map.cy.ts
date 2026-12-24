import { defineLocalRedirections } from '../support/local-url-redirects'

beforeEach(() => {
  defineLocalRedirections()

  // GEOSERVER stubs
  cy.intercept(
    'GET',
    '/geoserver/insee/ows?SERVICE=WMS&REQUEST=GetCapabilities',
    {
      fixture: 'insee-wms-getcapabilities.xml',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/ows?REQUEST=GetMap&SERVICE=WMS&VERSION=1.3.0&FORMAT=image%2Fpng&STYLES=&TRANSPARENT=true&LAYERS=rectangles_200m_menage_erbm*',
    {
      fixture: 'insee-rectangles_200m_menage_erbm.png',
    }
  )
  cy.intercept(
    { pathname: '/geoserver/insee/ows', query: { REQUEST: 'GetFeatureInfo' } },
    { fixture: 'insee-wms-getfeatureinfo.json' }
  )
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
