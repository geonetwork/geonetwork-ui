describe('dataset: header', () => {
  it('should display the title, badges and thumbnail', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-languages.toml',
    })
    cy.visit('/dataset/a3774ef6-809d-4dd1-984f-9254f49cbd0a')

    cy.step('should display back button and return to the dataset list')
    cy.get('datahub-record-page')
      .find('[data-cy="backButton"]')
      .eq(0)
      .should('be.visible')
      .click()
    cy.url().should('include', '/search')
    cy.go('back')

    cy.step('should display the favorite star')
    cy.get('datahub-record-page')
      .find('gn-ui-favorite-star')
      .eq(0)
      .should('be.visible')

    cy.step('should display the language switcher')
    cy.get('datahub-record-page')
      .find('gn-ui-language-switcher')
      .eq(0)
      .should('be.visible')

    cy.step('should display the title')
    cy.get('datahub-record-header')
      .find('header')
      .find('.font-title')
      .invoke('text')
      .invoke('trim')
      .should('not.eql', '')

    cy.step('should display the data type, last update and status')
    cy.visit('/dataset/01491630-78ce-49f3-b479-4b30dabc4c69')
    cy.get('[data-test="metadataBadges"]').as('infoBar')
    cy.get('@infoBar').children().should('have.length', 4)

    cy.step('should display the thumbnail image and magnify')
    cy.get('header')
      .find('gn-ui-image-overlay-preview')
      .as('overlay')
      .should('have.length', 1)
    cy.get('@overlay').find('gn-ui-button').click()
    cy.get('[data-test=lightbox-image]').as('lightbox')
    cy.get('@lightbox').click()
    cy.get('@lightbox').should('not.exist')
  })

  it('should display the navigation bar when scrolling down', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-languages.toml',
    })
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    // wait for the page to load before scrolling
    cy.get('datahub-record-data-preview').should('exist')

    cy.step('should not display the navigation bar before scrolling down')
    cy.get('datahub-record-page')
      .find('datahub-navigation-bar')
      .should('not.be.visible')

    // call wait to yield control to browser and let pending operations complete
    // eslint-disable-next-line cypress/no-unnecessary-waiting
    cy.wait(0)

    cy.scrollTo(0, 1000)

    cy.step(
      'should display the back button (in navigation bar and hide in header)'
    )
    cy.get('datahub-record-page')
      .find('[data-cy="backButton"]')
      .eq(1)
      .should('be.visible')

    cy.get('datahub-record-page')
      .find('[data-cy="backButton"]')
      .eq(0)
      .should('not.be.visible')

    cy.step(
      'should display the favorite star (in navigation bar and hide in header)'
    )
    cy.get('datahub-record-page')
      .find('gn-ui-favorite-star')
      .eq(1)
      .should('be.visible')

    cy.get('datahub-record-page')
      .find('gn-ui-favorite-star')
      .eq(0)
      .should('not.be.visible')

    cy.step(
      'should display the language switcher (in navigation bar and hide in header)'
    )
    cy.get('datahub-record-page')
      .find('gn-ui-language-switcher')
      .eq(1)
      .should('be.visible')

    cy.get('datahub-record-page')
      .find('gn-ui-language-switcher')
      .eq(0)
      .should('not.be.visible')

    cy.step('should display only the dataset sections')
    cy.get('datahub-navigation-bar')
      .find('[data-cy="capabilities"]')
      .should('not.be.visible')
    cy.get('datahub-navigation-bar')
      .find('[data-cy="data-preview"]')
      .should('be.visible')

    cy.step(
      'should display the gnUiAnchorLinkInViewClass when scrolling to the anchor'
    )
    cy.get('#data-preview').should('be.visible')
    cy.get('#data-preview').should('be.visible').scrollIntoView()
    cy.get('[data-cy="data-preview"]').should(
      'have.class',
      '!border-b-primary border-b-[3px]'
    )

    cy.step('should scroll down when clicking on anchor title')
    cy.get('datahub-record-page')
      .find('datahub-record-downloads')
      .should('exist')
    cy.get('datahub-record-downloads').should('be.visible')
    cy.get('datahub-record-internal-links').should('be.visible')
    cy.window()
      .its('scrollY')
      .then((initialScroll) => {
        cy.get('[data-cy="resources"]').click({ force: true })
        cy.window().its('scrollY').should('be.gt', initialScroll)
      })

    cy.step('should not display the "no link" block when there are links')
    cy.get('[data-test=dataset-has-no-link-block]').should('not.exist')
  })

  it('should display the navigation bar on mobile', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-languages.toml',
    })
    cy.viewport(375, 667)
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    // wait for the page to load before scrolling
    cy.get('datahub-record-data-preview').should('exist')

    cy.step('should not display the navigation bar before scrolling down')
    cy.get('datahub-record-page')
      .find('datahub-navigation-bar')
      .should('not.be.visible')
    cy.get('#resources').scrollIntoView()

    cy.step(
      'should display only the (active) resources section anchor and hide the mobile menu'
    )
    cy.get('datahub-navigation-bar')
      .find('[data-cy="resources-mobile-title"]')
      .should('be.visible')
    cy.get('datahub-navigation-bar')
      .find('[data-cy="resources-mobile-menu"]')
      .should('not.exist')
  })

  it('should display the edit link when configured and the user can edit', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-edit-url-template.toml',
    })
    cy.login()
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    cy.step('should display the edit link on editable dataset')
    cy.get('datahub-record-page')
      .find('[data-cy=editButton]')
      .should('be.visible')

    cy.visit('/dataset/01491630-78ce-49f3-b479-4b30dabc4c69')

    cy.step(
      'should not display the edit link on non editable dataset (harvested)'
    )
    cy.get('datahub-record-page')
      .find('[data-cy=editButton]')
      .should('not.exist')
  })
})
