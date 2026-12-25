describe('errors', () => {
  const searchRequest = {
    method: 'POST',
    pathname: '**/search/records/_search',
  }

  it('should display an error when the catalog does not answer properly', () => {
    cy.step('should display an error when the catalog cannot be reached')
    cy.intercept(searchRequest, { forceNetworkError: true })
    cy.visit('/search')
    cy.get('[data-test="could-not-reach-api-error"]').should('be.visible')

    cy.step('should display an error when the search fails')
    cy.intercept(searchRequest, { statusCode: 500, body: {} })
    cy.visit('/search')
    cy.get('[data-test="received-error-error"]').should('be.visible')
    cy.get('gn-ui-results-list-item').should('not.exist')
  })

  it('should display an error when the organization does not exist', () => {
    cy.visit('/organization/unknown-organization')
    cy.get('[data-test="org-not-found-error"]').should('be.visible')
  })
})
