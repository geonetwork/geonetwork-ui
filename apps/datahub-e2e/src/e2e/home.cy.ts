describe('home', () => {
  it('should display the news feed and the key figures', () => {
    cy.visit('/')

    cy.step('should end up on the news page')
    cy.url().should('match', /^http:\/\/localhost:[0-9]+\/news$/)

    cy.step('should select the right tab')
    cy.get('datahub-navigation-menu')
      .find('[data-cy="navigationTab"]')
      .eq(0)
      .should('have.class', 'decoration-primary')

    cy.step('should have a few datasets listed')
    cy.get('gn-ui-results-list').should('be.visible')
    cy.get('gn-ui-results-list-item')
      .should('have.length.gt', 0)
      .and('have.length.lt', 11)

    cy.step(
      'should display a figure with an icon for datasets and organizations'
    )
    cy.get('gn-ui-figure').should('have.length', 2)
    cy.get('gn-ui-figure').eq(0).find('ng-icon svg').should('be.visible')
    cy.get('gn-ui-figure').eq(1).find('ng-icon svg').should('be.visible')

    cy.step('should add more datasets to the news feed on "show more" click')
    cy.get('[data-cy="addMoreBtn"]').should('be.visible')
    cy.get('gn-ui-results-list-item').then((initialList) => {
      cy.get('[data-cy="addMoreBtn"]').click()
      cy.get('gn-ui-results-list-item').should(
        'have.length.gt',
        initialList.length
      )
    })
  })

  it('should open a dataset, the search page and the organizations page', () => {
    cy.visit('/')
    cy.step('should open a dataset from the news feed')
    cy.get('gn-ui-results-list-item').eq(3).click()
    cy.url().should('include', '/dataset/')

    cy.visit('/')
    cy.step('should open the search page from the datasets figure')
    cy.get('datahub-key-figures [href="/search"]').click()
    cy.url().should('include', '/search')

    cy.visit('/')
    cy.step('should open the organizations page from the organizations figure')
    cy.get('datahub-key-figures [href="/organisations"]').click()
    cy.url().should('include', '/organisations')
  })

  it('should only list the favorite records on "my favorites" click', () => {
    cy.login()
    cy.clearFavorites()
    cy.visit('/search')

    // select the 6th record as the new favorite
    cy.get('gn-ui-results-list-item').eq(6).as('favoriteItem')
    cy.get('@favoriteItem')
      .find('[data-cy=recordTitle]')
      .invoke('text')
      .as('favoriteTitle', { type: 'static' })
    cy.get('@favoriteItem').find('gn-ui-favorite-star button').click()

    // wait for the favorite count to change before filtering
    cy.get('@favoriteItem')
      .find('[data-test=favorite-count]')
      .should('have.text', '1')

    cy.get('datahub-header-badge-button[label$=favorites] button').click({
      force: true,
    })
    cy.get('gn-ui-results-list-item').should('have.length', 1)
    cy.get<string>('@favoriteTitle').then((favoriteTitle) =>
      cy
        .get('gn-ui-results-list-item [data-cy=recordTitle]')
        .should('have.text', favoriteTitle)
    )
  })
})
