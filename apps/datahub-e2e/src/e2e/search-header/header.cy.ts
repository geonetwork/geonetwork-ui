describe('header', () => {
  // the header moves when the page scrolls, and the click would miss the button
  const withoutScrolling = { scrollBehavior: false } as const

  const search = (text: string) =>
    cy.get('gn-ui-fuzzy-search').find('input').type(`{selectall}{del}${text}`)

  it('should display the title, the search and the navigation menu', () => {
    cy.visit('/')
    cy.get('[data-cy="dh-title"]').should('be.visible')
    cy.get('header')
      .should('have.css', 'background')
      .and('include', 'header_bg.webp')
    cy.get('gn-ui-fuzzy-search').should('be.visible')
    cy.get(
      'gn-ui-fuzzy-search [data-test="autocomplete-submit-btn"] button'
    ).should('be.visible')

    cy.step('should hide the navigation menu when scrolling down')
    cy.get('datahub-navigation-menu').find('button').as('menuButtons')
    cy.get('@menuButtons').eq(0).should('be.visible')
    cy.scrollTo(0, 1000)
    cy.get('@menuButtons').eq(0).should('not.be.visible')

    const pages = ['/news', '/search', '/organisations']
    pages.forEach((page, i) => {
      cy.visit('/')
      cy.step(`should open the ${page} page from the navigation menu`)
      cy.get('@menuButtons').eq(i).click(withoutScrolling)
      cy.url().should('include', page)
    })
  })

  it('should open the records suggested by the autocomplete', () => {
    const suggestions = [
      {
        kind: 'dataset',
        text: 'velo',
        title: ' Accroches vélos MEL ',
      },
      {
        kind: 'service',
        text: 'Orthophotos',
        title: ' Orthophotos 2021 - Service de visualisation REST ',
      },
      {
        kind: 'reuse',
        text: 'ongulés',
        title:
          ' Carte dynamique sur la répartition des ongulés sauvages en France ',
      },
      {
        // this record is a reuse because of its presentation form
        kind: 'reuse',
        text: 'e6fb02ee',
        title:
          ' Test dataset as map e6fb02ee - ENS SL047 - Pelouses sèches de la combe de Vaux (plan de situation) ',
      },
    ]
    suggestions.forEach(({ kind, text, title }) => {
      cy.visit('/')
      cy.step(`should open the ${kind} page (${text})`)
      search(text)
      cy.get('mat-option').should('have.text', title).click()
      cy.url().should('include', `/${kind}/`)
    })
  })

  it('should display the search results and clear the search', () => {
    const shouldShowSearchResults = () => {
      cy.get('mat-option').should('not.exist')
      cy.get('gn-ui-record-preview-row')
        .should('have.length', 1)
        .find('[data-cy="recordTitle"]')
        .should('contain', 'Accroches vélos MEL')
    }

    cy.visit('/')
    cy.step('should clear the text and stay on the news page')
    cy.get('gn-ui-fuzzy-search [data-test="clear-btn"] button').should(
      'not.exist'
    )
    search('velo')
    cy.get('mat-option').should('have.length', 1)
    cy.get('gn-ui-fuzzy-search [data-test="clear-btn"] button').click(
      withoutScrolling
    )
    cy.get('gn-ui-fuzzy-search').find('input').should('have.value', '')
    cy.url().should('include', '/news')

    cy.step('should display the results and close suggestions on button click')
    search('accroches')
    cy.get('mat-option').should('have.length', 1)
    cy.get(
      'gn-ui-fuzzy-search [data-test="autocomplete-submit-btn"] button'
    ).click(withoutScrolling)
    shouldShowSearchResults()

    cy.step('should display all the records again when clearing the search')
    cy.get('gn-ui-fuzzy-search [data-test="clear-btn"] button').click(
      withoutScrolling
    )
    cy.get('gn-ui-record-preview-row').should('have.length.gt', 1)

    cy.step('should display the results and close suggestions on enter')
    cy.visit('/')
    search('velo{enter}')
    shouldShowSearchResults()
  })

  it('should not suggest the feature catalogs', () => {
    cy.login() // the feature catalog is not visible otherwise
    cy.visit('/')
    search('catalog')
    cy.get('mat-option').should('exist')
    cy.get('mat-option').should('not.contain.text', 'Feature Catalog')
  })

  describe('warning banner', () => {
    beforeEach(() => {
      cy.login()
      cy.addTranslationKey()
    })
    after(() => {
      cy.login()
      cy.removeTranslationKey()
    })

    it('should only display the banner when its translation exists', () => {
      cy.visit('/search')
      cy.get('gn-ui-application-banner').should(
        'have.text',
        'This is a warning message that should be shown when the key is set'
      )

      cy.step('should not display the banner when the translation is deleted')
      cy.removeTranslationKey()
      cy.visit('/search')
      cy.get('datahub-navigation-menu').should('exist')
      cy.get('gn-ui-application-banner').should('not.exist')
    })
  })
})
