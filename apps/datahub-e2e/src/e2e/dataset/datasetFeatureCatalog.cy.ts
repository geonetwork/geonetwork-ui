describe('dataset: feature catalog', () => {
  // the link is always in the DOM, and the bar is only visible when scrolling
  const navigationLinkShouldBeShown = (shown: boolean) =>
    cy
      .get('datahub-navigation-bar [data-cy="feature-catalog"]')
      .should(shown ? 'not.have.css' : 'have.css', 'display', 'none')

  it('should list, expand and search several feature types', () => {
    cy.visit('/dataset/n_tri_lill_inondable_s_059')
    cy.get('#feature-catalog').should('exist')
    navigationLinkShouldBeShown(true)

    cy.step('should only expand the clicked feature type')
    cy.get('#feature-catalog gn-ui-expandable-panel').as('panels')
    cy.get('@panels').should('have.length.gt', 1)
    cy.get('#feature-catalog [data-cy="feature-type-content"]').should(
      'not.exist'
    )
    cy.get('@panels').first().click()
    cy.get('@panels')
      .first()
      .find('[data-cy="feature-type-content"]')
      .should('be.visible')
    cy.get('#feature-catalog [data-cy="feature-type-content"]').should(
      'have.length',
      1
    )

    cy.step('should filter the feature types and update the totals')
    cy.get('#feature-catalog input[type="text"]').as('searchInput')
    cy.get('[data-cy="total-objects"]')
      .invoke('text')
      .then((totalObjects) => {
        cy.get('[data-cy="total-attributes"]')
          .invoke('text')
          .then((totalAttributes) => {
            cy.get('@searchInput').type('Zone')
            cy.get('@panels').should('have.length', 1)
            cy.get('[data-cy="feature-type-content"]').should('be.visible')
            cy.get('[data-cy="total-objects"]').should('contain', '1')
            cy.get('[data-cy="total-attributes"]').should('contain', '9')

            cy.get('@searchInput').type('{selectall}{del}Zone autre')
            cy.get('@panels').should('not.exist')
            cy.get('[data-cy="total-objects"]').should('contain', '0')
            cy.get('[data-cy="total-attributes"]').should('contain', '0')

            cy.get('@searchInput').clear()
            cy.get('[data-cy="total-objects"]').should(
              'have.text',
              totalObjects
            )
            cy.get('[data-cy="total-attributes"]').should(
              'have.text',
              totalAttributes
            )
          })
      })
  })

  it('should directly show the attributes of a single feature type', () => {
    cy.visit('/dataset/accroche_velos')
    cy.get('#feature-catalog').should('exist')
    navigationLinkShouldBeShown(true)
    cy.get('#feature-catalog gn-ui-expandable-panel')
      .should('have.length', 1)
      .find('[data-cy="feature-type-content"]')
      .should('be.visible')
    cy.get('#feature-catalog .text-lg.font-bold').should('be.visible')
    cy.get('#feature-catalog .text-sm').should('be.visible')

    cy.step('should only display the total of attributes, without search')
    cy.get('[data-cy="total-attributes"]')
      .invoke('text')
      .should('match', /^\d+$/)
    cy.get('[data-cy="total-objects-label"]').should('not.exist')
    cy.get('#feature-catalog input[type="text"]').should('not.exist')
  })

  it('should not display the section without a feature catalog', () => {
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')
    // wait for the page to load
    cy.get('datahub-record-otherlinks gn-ui-external-link-card').should('exist')
    cy.get('#feature-catalog').should('not.exist')
    navigationLinkShouldBeShown(false)
  })

  it('should display the possible values of the attributes', () => {
    cy.intercept(
      'POST',
      '/geonetwork/srv/api/search/records/_search?bucket=bucket&relatedType=fcats*',
      {
        fixture: '_search_Exemple_de_catalogue_ISO19110_de_la_BDTOPO.json',
      }
    )
    cy.visit('/dataset/50aa3037-ac17-4c0d-ad15-b43a5a0929ae')

    cy.step('should not have a "Values" column when there are no values')
    cy.get('gn-ui-feature-catalog-list gn-ui-expandable-panel')
      .eq(0)
      .as('firstExpandableFeatType')
    cy.get('@firstExpandableFeatType').click()

    cy.get('@firstExpandableFeatType')
      .find('[data-cy="expandable-panel-content"]')
      .should('be.visible')
    cy.get('@firstExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(0)
      .should('have.text', ' Type ')
    cy.get('@firstExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(1)
      .should('have.text', ' Name ')
    cy.get('@firstExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(2)
      .should('have.text', ' Description ')

    cy.get('@firstExpandableFeatType')
      .find('[data-test="cell-content"]')
      .should('have.length', 33)

    // Close first panel
    cy.get('@firstExpandableFeatType')
      .find('[data-cy="expandable-panel-header"]')
      .click()

    cy.step('should have a "Values" column when there are values')
    cy.get('gn-ui-feature-catalog-list gn-ui-expandable-panel')
      .eq(1)
      .as('secondExpandableFeatType')
    cy.get('@secondExpandableFeatType').click()

    cy.get('@secondExpandableFeatType')
      .find('[data-cy="expandable-panel-content"]')
      .should('be.visible')
    cy.get('@secondExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(0)
      .should('have.text', ' Type ')
    cy.get('@secondExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(1)
      .should('have.text', ' Name ')
    cy.get('@secondExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(2)
      .should('have.text', ' Description ')
    cy.get('@secondExpandableFeatType')
      .find('[data-test="column-label"]')
      .eq(3)
      .should('have.text', ' Values ')

    cy.get('@secondExpandableFeatType')
      .find('[data-test="cell-content"]')
      .should('have.length', 40)

    cy.step('should show and close the popin with all the values')
    cy.get('@secondExpandableFeatType')
      .find('[data-cy="values-cell-popin-trigger"]')
      .eq(0)
      .as('secondExpandableFeatTypeCellPopin')
      .find('button')
      .eq(0)
      .click()

    // Scroll, because otherwise popin does not display
    cy.scrollTo(0, 700)
    cy.get('[data-cy="feat-catalog-scrollable"]').scrollTo('top')

    cy.get('[data-cy="cell-popin-content"]')
      .as('cellPopinContent')
      .should('be.visible')

    cy.get('@cellPopinContent').should('contain', 'Bananeraie')
    cy.get('@cellPopinContent').should('contain', 'Bois')
    cy.get('@cellPopinContent').should('contain', 'Canne à sucre')
    cy.get('@cellPopinContent').find('li').should('have.length', 17)

    cy.get('[data-cy="cell-popin-close"]').click()
    cy.get('@cellPopinContent').should('not.exist')
  })
})
