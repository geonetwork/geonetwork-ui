describe('organization page', () => {
  it('should display the details of the organization', () => {
    cy.visit('/organization/Barbie%20Inc.')

    cy.step('should display the organization name and website')
    cy.get('[data-test="organizationHeaderName"]').should(
      'contain',
      'Barbie Inc.'
    )
    cy.get('[data-test="organizationHeaderWebsiteLink"]')
      .should('be.visible')
      .should('have.attr', 'href', 'https://www.barbie-inc.com/')
      .and('have.attr', 'target', '_blank')

    cy.step('should expand the description on "read more" click')
    cy.get('[data-test="organizationDescription"]').should('be.visible')
    cy.get('gn-ui-max-lines')
      .invoke('height')
      .then((initialHeight) => {
        cy.get('gn-ui-max-lines').contains('Read more').click()
        cy.get('gn-ui-max-lines')
          .invoke('height')
          .should('be.gt', initialHeight)
      })

    cy.step('should display the logo, dataset count and email')
    cy.get('[data-test="organizationLogo"]').should('be.visible')
    cy.get('[data-test="organizationDatasetCount"]').should('be.visible')
    cy.get('[data-test="organizationEmail"]')
      .should('be.visible')
      .and('have.attr', 'href', 'mailto:contact@barbie-inc.com')

    cy.step('should display the last published datasets')
    cy.get('[data-test="orgPageLasPubDat"]').should('be.visible')
  })

  it('should open the previous page and the datasets of the organization', () => {
    cy.visit('/organisations')
    cy.visit('/organization/Barbie%20Inc.')

    cy.step('should go back to the previous page')
    cy.get('[data-cy="backButton"]').click()
    cy.url().should('include', '/organisations')

    for (const link of ['organizationDatasetCount', 'routerLinkButton']) {
      cy.visit('/organization/Barbie%20Inc.')
      cy.step(`should open the search filtered on the organization (${link})`)
      cy.get(`[data-test="${link}"]`)
        .should('be.visible')
        .and('have.prop', 'href')
        .and('include', '/search?organization=')
        .then((href) => {
          cy.get(`[data-test="${link}"]`).click()
          cy.url().should('eq', href)
        })
    }
  })
})
