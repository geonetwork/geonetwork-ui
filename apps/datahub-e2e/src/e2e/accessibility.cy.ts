import '../../../../tools/e2e/accessibility'

describe('accessibility', () => {
  it('should not add issues to the home page', () => {
    cy.visit('/news')
    cy.get('datahub-last-created gn-ui-results-list-item').should(
      'have.length.gt',
      0
    )
    cy.checkAccessibility(['button-name'])
  })

  it('should not add issues to the search page', () => {
    cy.visit('/search')
    cy.get('gn-ui-results-list-item').should('have.length', 10)
    cy.checkAccessibility([
      'aria-valid-attr-value',
      'button-name',
      'color-contrast',
      'nested-interactive',
    ])
  })

  it('should not add issues to the record page', () => {
    cy.visit('/dataset/accroche_velos')
    cy.get('datahub-record-apis gn-ui-api-card').should('exist')
    cy.get('gn-ui-user-feedback-item').should('exist')
    cy.checkAccessibility([
      'aria-progressbar-name',
      'aria-tab-name',
      'aria-valid-attr-value',
      'button-name',
      'color-contrast',
      'image-alt',
      'label',
      'scrollable-region-focusable',
    ])
  })

  it('should not add issues to the organizations page', () => {
    cy.visit('/organisations')
    cy.get('gn-ui-organisation-preview').should('have.length.gt', 0)
    cy.checkAccessibility([
      'aria-valid-attr-value',
      'button-name',
      'color-contrast',
      'label',
    ])
  })
})
