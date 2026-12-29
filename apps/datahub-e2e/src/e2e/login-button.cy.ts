describe('login button', () => {
  const RECORD_PAGE = '/dataset/04bcec79-5b25-4b16-b635-73115f7456e4'

  it('should not be displayed unless configured', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-languages.toml',
    })
    cy.visit('/search')
    cy.get('datahub-home-header gn-ui-language-switcher').should('be.visible')
    cy.get('gn-ui-results-list-item').should('have.length.gt', 0)
    cy.get('[data-test=login-button]').should('not.exist')
  })

  describe('when configured', () => {
    beforeEach(() => {
      cy.intercept('GET', '/assets/configuration/default.toml', {
        fixture: 'config-with-login-button.toml',
      })
    })

    it('should be displayed at the same position in the header of all pages', () => {
      const pages = [
        ['/news', 'datahub-home-header'],
        ['/search', 'datahub-home-header'],
        ['/organisations', 'datahub-home-header'],
        [RECORD_PAGE, 'datahub-record-header'],
        ['/organization/DREAL', 'datahub-organization-header'],
      ]
      let expected: { right: number; top: number }
      for (const [page, header] of pages) {
        cy.visit(page)
        cy.get(`${header} [data-test=login-button]`)
          .should('be.visible')
          .and(($button) => {
            const { right, top } = $button[0].getBoundingClientRect()
            expected ??= { right, top }
            expect(right, `right on ${page}`).to.be.closeTo(expected.right, 0.5)
            expect(top, `top on ${page}`).to.be.closeTo(expected.top, 0.5)
          })
      }
    })

    it('should not be cut in the compact bar of a record on small screens', () => {
      cy.viewport(360, 780)
      cy.visit(RECORD_PAGE)
      cy.get('datahub-record-metadata gn-ui-expandable-panel').should('exist')
      cy.scrollTo(0, 1000)
      cy.get('datahub-navigation-bar gn-ui-language-switcher').should(
        'be.visible'
      )
      cy.get('datahub-navigation-bar [data-test=login-button]').should(
        ($button) => {
          const { left, right } = $button[0].getBoundingClientRect()
          expect(left).to.be.greaterThan(0)
          expect(right).to.be.at.most(360)
        }
      )
    })

    it('should lead to the login page, and back to the current search', () => {
      cy.visit('/search')
      cy.get('gn-ui-fuzzy-search').type('velo{enter}')
      cy.url().should('include', 'q=velo')

      // the login page is given the whole URL of the search, including its query params
      cy.url().then((searchUrl) => {
        cy.get('[data-test=login-button]').should(($link) => {
          const loginUrl = new URL($link.prop('href'))
          expect(loginUrl.pathname).to.include('catalog.signin')
          expect(loginUrl.searchParams.get('redirect')).to.equal(searchUrl)
        })
      })
      cy.get('[data-test=login-button]').click({ scrollBehavior: false })
      cy.url().should('include', '/catalog.signin?redirect=')
    })

    it('should show the user information and log out from the current page', () => {
      cy.login('barbie', 'p4ssworD_')
      cy.visit('/search?q=velo')
      cy.get('gn-ui-results-list-item').should('have.length', 1)
      cy.get('[data-test=account-button]')
        .should('contain.text', 'Barbara Roberts')
        .find('button')
        .click({ scrollBehavior: false })
      cy.get('[data-test=account-panel]')
        .should('be.visible')
        .and('contain.text', 'barbie@email.org')
        .and('contain.text', 'Barbie Inc.')
      cy.screenshot({ capture: 'viewport' })

      cy.get('[data-test=logout-button] button').click({
        scrollBehavior: false,
      })
      cy.get('[data-test=login-button]').should('be.visible')
      cy.get('[data-test=account-button]').should('not.exist')
      cy.url().should('include', '/search?q=velo')
    })
  })
})
