import { stubInseeServices } from '../../../../tools/e2e/stubs'
import { defineLocalRedirections } from '../support/local-url-redirects'

beforeEach(() => {
  defineLocalRedirections()
  stubInseeServices()
})

it('gn-dataset-view-table', () => {
  cy.visit('/webcomponents/gn-dataset-view-table.html')
  cy.get('gn-ui-data-table').should('be.visible')
  cy.get('gn-ui-data-table').find('table').as('table')

  // should display the table with 10 rows
  cy.get('@table').find('tbody').children('tr').should('have.length', 10)
  cy.screenshot({ capture: 'fullPage' })

  // should sort the table on column click
  cy.get('@table').find('th').eq(1).click()
  cy.get('@table')
    .find('td')
    .eq(1)
    .invoke('text')
    .then((firstValue) => {
      cy.get('@table').find('th').eq(1).click()
      cy.get('@table')
        .find('td')
        .eq(1)
        .invoke('text')
        .should('not.eq', firstValue)
    })

  // should display 10 rows with different data when clicking next page
  cy.get('mat-paginator').as('pagination')
  cy.get('@table')
    .find('td')
    .eq(1)
    .invoke('text')
    .then((firstValue) => {
      cy.get('@pagination').find('button').eq(2).click()
      cy.get('@table')
        .find('td')
        .eq(1)
        .invoke('text')
        .should('not.eq', firstValue)
      cy.get('@table').find('tbody').children('tr').should('have.length', 10)
    })
})
