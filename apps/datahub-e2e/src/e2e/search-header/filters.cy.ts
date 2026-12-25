describe('filters and sorts', () => {
  it('should sort the results from the "latest" and "popular" buttons', () => {
    const shouldBeSortedBy = (sort: string) => {
      cy.url().should('include', '/search')
      cy.get('gn-ui-sort-by gn-ui-dropdown-selector')
        .getActiveDropdownOption()
        .should('have.attr', 'data-cy-value', sort)
      cy.clickOnBody()
    }

    // these buttons can only be clicked while the header is expanded
    cy.visit('/news')
    cy.get('gn-ui-fuzzy-search').next().find('button').as('sortButtons')
    cy.get('@sortButtons').should('have.length', 2)

    cy.step('should sort by latest date')
    cy.get('@sortButtons').eq(0).click()
    shouldBeSortedBy('desc,resourceDate.date')
    // only show the datasets, to get the same results locally and in the CI
    cy.get('[data-cy="inlineFilter-dataset"]').click()
    cy.get('gn-ui-results-list-item')
      .first()
      .should('have.attr', 'data-cy', '85fb799c-aa0e-4d3a-8d6c-a574fde607e0')

    cy.step('should sort by popularity')
    cy.visit('/news')
    cy.get('@sortButtons').eq(1).click()
    shouldBeSortedBy('desc,userSavedCount')
  })

  describe('kind of record', () => {
    const shouldBeFilteredOn = (kinds: string[], resultsCount: number) => {
      for (const kind of ['all', 'dataset', 'service', 'reuse']) {
        cy.get(`[data-cy="inlineFilter-${kind}"]`).should(
          kinds.includes(kind) ? 'have.attr' : 'not.have.attr',
          'aria-pressed',
          'true'
        )
      }
      cy.get('[data-cy="resultsHitsFound"]').should(
        'contain.text',
        `${resultsCount} `
      )
    }

    it('should filter the results from the buttons', () => {
      cy.visit('/search')
      shouldBeFilteredOn(['all'], 33)
      cy.url().should('not.contain', 'recordKind=')

      cy.step('should only select one kind at a time and update the url')
      const resultsCounts = { dataset: 19, service: 10, reuse: 4 }
      for (const [kind, count] of Object.entries(resultsCounts)) {
        cy.get(`[data-cy="inlineFilter-${kind}"]`).click()
        shouldBeFilteredOn([kind], count)
        cy.url().should('contain', `recordKind=${kind}`)
      }

      cy.step('should remove the filter with the "all" button')
      cy.get('[data-cy="inlineFilter-all"]').click()
      shouldBeFilteredOn(['all'], 33)
      cy.url().should('not.contain', 'recordKind=')

      cy.step('should remove the filter when clicking it again')
      cy.get('[data-cy="inlineFilter-dataset"]').click()
      shouldBeFilteredOn(['dataset'], 19)
      cy.get('[data-cy="inlineFilter-dataset"]').click()
      shouldBeFilteredOn(['all'], 33)
      cy.url().should('not.contain', 'recordKind=')
    })

    it('should filter the results from the url', () => {
      cy.visit('/search?recordKind=dataset')
      shouldBeFilteredOn(['dataset'], 19)

      cy.visit('/search?recordKind=service')
      shouldBeFilteredOn(['service'], 10)

      cy.visit('/search?recordKind=reuse')
      shouldBeFilteredOn(['reuse'], 4)

      cy.visit('/search?recordKind=dataset,service')
      shouldBeFilteredOn(['dataset', 'service'], 29)
    })
  })
})
