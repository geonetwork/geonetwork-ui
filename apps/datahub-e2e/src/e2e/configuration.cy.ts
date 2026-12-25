import { stubInseeServices } from '../../../../tools/e2e/stubs'

describe('configuration', () => {
  describe('search and login settings', () => {
    beforeEach(() => {
      cy.intercept('GET', '/assets/configuration/default.toml', {
        fixture: 'config-with-search-settings.toml',
      })
    })

    it('should apply the filters and the sort of a search preset', () => {
      cy.visit('/')
      cy.get('datahub-home-header')
        .contains('button', 'Alpine Convention')
        .click()
      cy.location('search').should((search) => {
        const params = new URLSearchParams(search)
        expect(params.get('q')).to.eq('Alpenkonvention')
        expect(params.get('isSpatial')).to.eq('yes')
        expect(params.get('_sort')).to.eq('-resourceDate.date')
      })
      cy.get('gn-ui-results-list-item').should('have.length', 1)
    })

    it('should only search in the configured language', () => {
      cy.visit('/search?q=Alpenkonvention')
      cy.get('[data-cy="resultsHitsFound"]').should('contain.text', '1 ')
      cy.visit('/search?q=Convention des Alpes')
      cy.get('[data-cy="resultsHitsFound"]').should('contain.text', 'No ')
    })

    it('should use the configured login page', () => {
      cy.visit('/dataset/accroche_velos')
      cy.get('datahub-record-user-feedbacks a')
        .should('have.attr', 'href')
        .and('match', /^\/my-login\?service=http.*accroche_velos/)
    })
  })

  it('should share the preview and open it in an external viewer', () => {
    stubInseeServices()
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-sharing.toml',
    })
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    cy.step('should offer a permalink to the web component')
    cy.get('gn-ui-data-view-permalink input')
      .invoke('val')
      .should((permalink) => {
        const { pathname, searchParams } = new URL(permalink as string)
        expect(pathname).to.eq('/datahub/wc-embedder.html')
        expect(searchParams.get('e')).to.eq('gn-dataset-view-map')
        expect(searchParams.getAll('a')).to.include(
          'dataset-id=04bcec79-5b25-4b16-b635-73115f7456e4'
        )
      })

    cy.step('should open the layer in the external viewer')
    cy.window().then((win) => cy.stub(win, 'open').as('windowOpen'))
    cy.get('gn-ui-external-viewer-button button').click()
    cy.get('@windowOpen').should(
      'be.calledWith',
      'https://my.viewer/?url=https%3A%2F%2Fwww.geo2france.fr%2Fgeoserver%2Finsee%2Fows&layer=rectangles_200m_menage_erbm&type=wms',
      '_blank'
    )
  })
})
