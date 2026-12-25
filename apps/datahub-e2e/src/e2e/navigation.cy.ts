const waitForResults = () =>
  cy.get('gn-ui-results-list-item').should('have.length.gt', 0)

// by default Cypress scrolls the page before a click, which folds the header
const WITHOUT_SCROLLING = { scrollBehavior: false } as const

describe('navigation', () => {
  it('should translate the pages and keep the chosen language', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-languages.toml',
    })
    cy.visit('/')
    cy.get('datahub-navigation-menu').should('contain.text', 'Organizations')

    cy.step('should translate the page')
    cy.get('gn-ui-language-switcher gn-ui-dropdown-selector')
      .openDropdown()
      .contains('button', 'FR')
      .click()
    cy.get('datahub-navigation-menu').should('contain.text', 'Organisations')
    cy.title().should('eq', 'Accueil | Datahub')

    cy.step('should keep the language on the other pages')
    cy.visit('/search')
    cy.get('datahub-navigation-menu').should('contain.text', 'Organisations')
    cy.get('gn-ui-language-switcher').should('contain.text', 'FR')
  })

  it('should update the title of the page', () => {
    cy.visit('/')
    cy.title().should('eq', 'Home | Datahub')
    waitForResults()
    cy.get('datahub-navigation-menu')
      .contains('button', 'Organizations')
      .click(WITHOUT_SCROLLING)
    cy.title().should('eq', 'Organizations | Datahub')
    cy.visit('/search')
    cy.title().should('eq', 'Catalog | Datahub')
    cy.visit('/dataset/accroche_velos')
    cy.title().should('eq', 'Accroches vélos MEL | Datahub')
  })

  it('should browse the catalog on mobile', () => {
    cy.viewport('iphone-x')
    cy.visit('/')

    waitForResults()

    cy.step('should display the menu at the bottom of the screen')
    cy.get('datahub-navigation-menu .fixed')
      .should('be.visible')
      .contains('button', 'Catalog')
      .click(WITHOUT_SCROLLING)
    cy.url().should('include', '/search')

    cy.step('should search and open a dataset')
    cy.get('gn-ui-fuzzy-search input').type('velo{enter}')
    cy.get('gn-ui-results-list-item').should('have.length', 1).click()
    cy.url().should('include', '/dataset/accroche_velos')
    cy.get('datahub-record-header').should(
      'contain.text',
      'Accroches vélos MEL'
    )
  })
})
