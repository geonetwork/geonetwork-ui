describe('service page: linked records', () => {
  beforeEach(() => {
    cy.visit('/service/ce551730-ee1a-4de3-9b49-7e432375d08a')
  })
  it('should display the linked records section', () => {
    cy.step('should display the linked records')
    cy.get('datahub-record-linked-records').should('be.visible')

    cy.step('should display the linked records with the correct title')
    cy.get('datahub-record-linked-records')
      .find('h2')
      .should('contain', 'Associated content')

    cy.step(
      'should display the source datasets with the correct number of records'
    )
    cy.get('datahub-record-internal-links')
      .find('h3')
      .first()
      .as('sourceDatasetsTitle')
      .should('contain', 'Source datasets')
    cy.get('@sourceDatasetsTitle').next('span').should('contain', '(1)')

    cy.step('should not display any other linked records')
    cy.get('datahub-record-linked-records datahub-record-internal-links')
      .find('h3')
      .eq(1)
      .should('not.exist')
  })
})
