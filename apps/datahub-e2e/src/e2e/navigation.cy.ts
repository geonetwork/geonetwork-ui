const waitForResults = () =>
  cy.get('gn-ui-results-list-item').should('have.length.gt', 0)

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
      .contains('[data-cy="navigationTab"]', 'Organizations')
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
      .contains('[data-cy="navigationTab"]', 'Catalog')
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

  it('should show the title of a record while it is loading', () => {
    cy.visit('/search?q=velo')
    waitForResults()

    let sendRecord: () => void
    const canSend = new Cypress.Promise<void>((resolve) => {
      sendRecord = resolve
    })
    cy.intercept('POST', '**/_search*', (req) => {
      if (req.body.query.ids?.values.includes('accroche_velos')) return canSend
    })
    cy.get('gn-ui-results-list-item').click()
    cy.get('datahub-record-header h1').should(
      'contain.text',
      'Accroches vélos MEL'
    )
    cy.get('datahub-record-downloads')
      .should('not.exist')
      .then(() => sendRecord())
    cy.get('datahub-record-downloads').should('be.visible')
  })

  it('should correct the address of a record without loading it twice', () => {
    const uuid = '00487222-9fc0-490c-8f28-07dda6df08fc'
    let loads = 0
    cy.intercept('POST', '**/_search*', (req) => {
      if (req.body.query.ids?.values.includes(uuid)) loads++
    })
    cy.visit(`/dataset/${uuid}`)
    cy.location('pathname').should('eq', `/service/${uuid}`)
    cy.get('datahub-record-page #resources')
      .should('be.visible')
      .then(() => expect(loads).to.eq(1))
  })
})
