import { stubInseeServices } from '../../../../../tools/e2e/stubs'

beforeEach(() => {
  stubInseeServices()

  // OPENDATASOFT stub
  cy.intercept(
    'GET',
    '/explore/dataset/population-millesimee-communes-francaises/download?format=csv&timezone=Europe/Berlin&use_labels_for_header=false',
    {
      fixture: 'population-millesimee-communes-francaises.csv',
    }
  )

  // OGC API stubs
  cy.intercept(
    'GET',
    '/data/ogcapi/collections/liste-des-jardins-familiaux-et-partages-de-roubaix/items?limit=1&f=json',
    {
      fixture: 'liste-des-jardins-familiaux-et-partages-de-roubaix_items.json',
    }
  )
  cy.intercept(
    'GET',
    '/data/ogcapi/collections/covoit-mel/items?limit=1&f=json',
    {
      fixture: 'covoit-mel_items.json',
    }
  )
  cy.intercept(
    'GET',
    '/data/ogcapi/collections/liste-des-jardins-familiaux-et-partages-de-roubaix?f=json',
    {
      fixture: 'liste-des-jardins-familiaux-et-partages-de-roubaix.json',
    }
  )
  cy.intercept('GET', '/data/ogcapi/collections/covoit-mel?f=json', {
    fixture: 'covoit-mel.json',
  })
  cy.intercept('GET', '/data/ogcapi/collections?f=json', {
    fixture: 'ogcapi_collections.json',
  })
  cy.intercept('GET', '/data/ogcapi/conformance?f=json', {
    fixture: 'ogcapi_conformance.json',
  })
  cy.intercept('GET', '/data/ogcapi?f=json', {
    fixture: 'ogcapi.json',
  })
})

describe('dataset page', () => {
  it('should display the description, details and producer of the dataset', () => {
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    cy.step(
      'should not display a meta tag with name="robots" and content="noindex"'
    )
    cy.get('datahub-record-metadata').find('[id="about"]').should('exist')
    cy.get('meta[name="robots"]').should('not.exist')

    cy.step('should display the description')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-markdown-parser')
      .invoke('text')
      .invoke('trim')
      .should('not.eql', '')

    cy.step('should display the read more button and expand description')
    cy.visit('/dataset/01491630-78ce-49f3-b479-4b30dabc4c69')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-max-lines')
      .first()
      .as('maxLines')
    cy.get('@maxLines').find('.ease-out').should('exist')
    cy.get('[data-cy=readMoreButton]').first().click()
    cy.get('@maxLines').find('.ease-in').should('exist')
    cy.go('back')

    cy.step('should display the contact details')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-metadata-contact')
      .should('have.length', 1)
    cy.get('[data-cy="contact-email"]').invoke('text').should('include', '@')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-metadata-catalog')
      .should('have.length', 1)

    cy.step('should display the catalog details')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-metadata-catalog')
      .children('div')
      .children('p')
      .eq(1)
      .invoke('text')
      .invoke('trim')
      .should('not.eql', '')

    cy.step('should display the keywords')
    cy.get('.metadata-info-keywords')
      .find('gn-ui-badge')
      .should('have.length.gt', 0)

    cy.step('should display four expandable panels')
    cy.get('datahub-record-metadata')
      .find('gn-ui-expandable-panel')
      .should('have.length', 4)

    cy.step('should display the lineage')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-markdown-parser')
      .invoke('text')
      .invoke('trim')
      .should('not.eq', '')

    cy.step('should display one contact pill in the contacts panel')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-expandable-panel')
      .eq(1)
      .click()
    cy.get('gn-ui-expandable-panel')
      .eq(1)
      .children('div')
      .eq(1)
      .find('[data-test="contact-pill"]')
      .should('have.length', 1)

    cy.step('should display the data producer elements')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-thumbnail')
      .should('be.visible')
    cy.get('datahub-record-metadata')
      .find('[data-cy="metadata-organization"]')
      .children('div')
      .children('div')
      .should('have.length', 4)

    cy.step(
      'should display the resource creation date (for resource), the publication date (for resource), the frequency, the languages and the temporal extent'
    )
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-expandable-panel')
      .eq(2)
      .click()
    cy.get('gn-ui-expandable-panel')
      .eq(2)
      .children('div')
      .eq(1)
      .children('div')
      .children('div')
      .eq(1)
      .children('div')
      .as('aboutContent')
    cy.get('@aboutContent').should('have.length', 4)
    cy.get('@aboutContent')
      .eq(0)
      .children('p')
      .eq(1)
      .invoke('attr', 'title')
      .should('contain', '9/22/2020')
    cy.get('@aboutContent')
      .eq(1)
      .children('p')
      .eq(1)
      .invoke('attr', 'title')
      .should('contain', '3/17/2024')

    cy.step('should not display the same text twice in the constraints')

    // this dataset has the same text for the license and the legal constraints
    cy.visit('/dataset/9e1ea778-d0ce-4b49-90b7-37bc0e448300')
    cy.get('datahub-record-metadata')
      .find('gn-ui-expandable-panel')
      .first()
      .click()
    cy.get('datahub-record-metadata')
      .find('gn-ui-expandable-panel')
      .first()
      .children('div')
      .eq(1)
      .children('div')
      .children('div')
      .should('have.length', 1)

    cy.go('back')

    cy.step('should go to provider website on click')
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-metadata-contact')
      .children('div')
      .children('div')
      .find('a')
      .first()
      .as('proviLink')

    cy.get('@proviLink')
      .invoke('attr', 'href')
      .should('eq', 'https://www.geo2france.fr/')

    cy.step(
      'should go to dataset search page when clicking on keyword and filter by keyword'
    )
    cy.get('.metadata-info-keywords')
      .find('gn-ui-badge')
      .should('have.length.gt', 0)
      .eq(2)
      .as('keyword')

    cy.get('@keyword').invoke('text').invoke('toUpperCase').as('keywordText')
    cy.get('@keyword').first().click()
    cy.url().should('include', '/search?q=')
    cy.get('gn-ui-fuzzy-search')
      .find('input')
      .then(function (input) {
        cy.wrap(input).should('have.value', this.keywordText)
      })
    cy.go('back')

    cy.step(
      'should go to dataset search page when clicking on org name and filter by org'
    )
    cy.get('[data-cy="organization-name-link"]').eq(0).click()
    cy.url().should('include', '/search?organization=')

    cy.go('back')

    cy.step('should not display DOI when not available')
    cy.get('gn-ui-metadata-doi').should('not.exist')

    cy.step('should display DOI when available')
    cy.visit('/dataset/9e1ea778-d0ce-4b49-90b7-37bc0e448300')
    cy.get('gn-ui-metadata-doi').should('be.visible')
    cy.get('gn-ui-metadata-doi')
      .find('p')
      .eq(1)
      .invoke('text')
      .invoke('trim')
      .should('not.be.empty')
    cy.get('gn-ui-metadata-doi')
      .find('a[target="_blank"]')
      .should('exist')
      .and('have.attr', 'href')
      .and('include', 'doi.org')

    cy.step('should copy DOI to clipboard')
    cy.window().then((win) =>
      cy.stub(win.navigator.clipboard, 'writeText').as('copyDoi')
    )
    cy.get('gn-ui-metadata-doi').find('button[type="button"]').click()
    cy.get('@copyDoi').should('have.been.calledWithMatch', '10.')
  })

  it('should open and close the details of a contact', () => {
    cy.visit('/dataset/01491630-78ce-49f3-b479-4b30dabc4c69')

    // open the contacts panel
    cy.get('datahub-record-metadata')
      .find('[id="about"]')
      .find('gn-ui-expandable-panel')
      .eq(1)
      .click()
    cy.get('[data-test="contact-pill"]').first().as('contactPill')

    cy.step('should open the contact details overlay when clicking the pill')
    cy.get('@contactPill').click()
    cy.get('[data-test="contact-details"]').should('be.visible')

    cy.step('should display the contact name matching the pill label')
    cy.get('@contactPill')
      .find('span[title]')
      .invoke('text')
      .invoke('trim')
      .then((pillLabel) => {
        expect(pillLabel).to.not.eql('')
        cy.get('[data-test="contact-details-name"]')
          .invoke('text')
          .invoke('trim')
          .should('eql', pillLabel)
      })

    cy.step('should display the contact email as a mailto link')
    cy.get('[data-test="contact-details-email"]')
      .invoke('text')
      .should('include', '@')
    cy.get('[data-test="contact-details-email"]')
      .invoke('attr', 'href')
      .should('match', /^mailto:/)

    cy.step('should close the overlay when clicking the pill again')
    cy.get('@contactPill').click()
    cy.get('[data-test="contact-details"]').should('not.exist')

    cy.step('should close the overlay when clicking outside of it')
    cy.get('@contactPill').click()
    cy.get('[data-test="contact-details"]').should('be.visible')
    // click the page title, which sits above the overlay and is not covered by it
    cy.get('datahub-record-header').find('h1').first().click()
    cy.get('[data-test="contact-details"]').should('not.exist')
  })

  it('should display the metadata quality when enabled', () => {
    function scoreIs100Percent() {
      cy.step('should display the score')
      cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
        .eq(0)
        .find('[data-cy=progressPercentage]')
        .invoke('text')
        .invoke('trim')
        .should('eql', '100%')
      //100%, 8 OK , 0 Warning
      cy.get('gn-ui-metadata-quality')
        .find('gn-ui-popover')
        .first()
        .trigger('mouseenter')
      cy.get('gn-ui-metadata-quality-item [data-cy="matCheck"]').should(
        'have.length',
        8
      )
      cy.get('gn-ui-metadata-quality-item [data-cy="matWarningAmber"]').should(
        'have.length',
        0
      )
    }
    // this will enable metadata quality widget
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-metadata-quality.toml',
    })

    // Score is less than 100%
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    cy.step('should display the score')
    cy.get('gn-ui-metadata-quality gn-ui-progress-bar')
      .eq(0)
      .find('[data-cy=progressPercentage]')
      .invoke('text')
      .invoke('trim')
      .should('eql', '87%')

    cy.step('should not check all the criteria')
    cy.get('gn-ui-metadata-quality')
      .find('gn-ui-popover')
      .first()
      .trigger('mouseenter')
    cy.get('gn-ui-metadata-quality-item')
      .eq(3)
      .find('[data-cy="matWarningAmber"]')
      .should('exist')
    //87%, 7 OK , 1 Warning
    cy.get('gn-ui-metadata-quality-item [data-cy="matCheck"]').should(
      'have.length',
      7
    )
    cy.get('gn-ui-metadata-quality-item [data-cy="matWarningAmber"]').should(
      'have.length',
      1
    )

    // Score is 100%
    cy.visit('/dataset/6d0bfdf4-4e94-48c6-9740-3f9facfd453c')
    scoreIs100Percent()

    // Score is 100% (for a document that is classified as a dataset)
    cy.visit('/dataset/85fb799c-aa0e-4d3a-8d6c-a574fde607e0')
    scoreIs100Percent()
  })

  it('should list and filter the downloads', () => {
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

    cy.step('should have a list of downloads based on the WFS capabilities')
    const shouldListFormats = (formats: string[]) =>
      cy
        .get('datahub-record-downloads')
        .find(
          'gn-ui-block-list gn-ui-download-item [data-cy="download-format"]'
        )
        .should((badges) => {
          const shown = badges.toArray().map((badge) => badge.innerText.trim())
          expect(shown).to.eql(formats)
        })
    cy.get('datahub-record-downloads')
      .find('gn-ui-pagination-dots button')
      .as('pages')
    shouldListFormats(['csv', 'excel', 'json', 'shp'])
    cy.get('@pages').eq(1).click()
    shouldListFormats(['gml', 'kml', 'gpkg', 'zip'])
    cy.get('@pages').eq(2).click()
    shouldListFormats(['dxf'])

    cy.step(
      'should have filter buttons for each download types + all and others'
    )
    cy.get('[data-cy="download-format-filters"]')
      .find('gn-ui-button')
      .should('have.length', 6)
    cy.get('[data-cy="download-format-filters"]')
      .find('gn-ui-button')
      .then((buttons) => {
        const formats = buttons
          .toArray()
          .map((button) => button.getAttribute('data-format'))
        expect(formats).to.eql(['all', 'csv', 'excel', 'json', 'shp', 'others'])
      })

    cy.step('should filter the download list on format filter click')
    cy.get('[data-cy="download-format-filters"]')
      .find('gn-ui-button')
      .children('button')
      .eq(1)
      .as('filterFormat')
    cy.get('@filterFormat').click()
    cy.get('@filterFormat').then((btn) => {
      const filterFormat = btn.text().trim()
      cy.get('gn-ui-download-item')
        .find('[data-cy="download-format"]')
        .filter(':visible')
        .invoke('text')
        .invoke('trim')
        .should('eq', filterFormat)
    })

    cy.step('should download a file on click')
    cy.get('datahub-record-downloads')
      .find('gn-ui-download-item')
      .first()
      .find('a')
      .first()
      .as('downloadLink')
    cy.get('@downloadLink')
      .invoke('attr', 'href')
      .should(
        'include',
        'wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=csv'
      )
    // note: we're not trying to download the file anymore as there's no way to intercept the request

    cy.step(
      'should display the full list after clicking two times on one filter'
    )
    cy.get('datahub-record-downloads')
      .find('gn-ui-button')
      .children('button')
      .eq(3)
      .as('filterFormat')
    cy.get('@filterFormat').click()
    cy.get('datahub-record-downloads')
      .find('[data-cy="download-format"]')
      .filter(':visible')
      .its('length')
      .then((l1) => {
        cy.get('@filterFormat').click()
        cy.get('datahub-record-downloads')
          .find('[data-cy="download-format"]')
          .filter(':visible')
          .its('length')
          .then((l2) => expect(l2).to.not.equal(l1))
      })
  })

  it('should list the links and APIs', () => {
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')
    cy.get('datahub-record-otherlinks').as('otherLinks')

    // display on desktop
    cy.step('should display links in a grid layout')
    cy.viewport(1200, 800)
    cy.get('@otherLinks').find('gn-ui-block-list').should('be.visible')
    cy.get('@otherLinks').find('gn-ui-carousel').should('not.exist')

    cy.step('should not show pagination when 4 links or less')
    cy.viewport(1200, 800)
    cy.get('@otherLinks').find('gn-ui-pagination-dots').should('not.be.visible')
    cy.get('@otherLinks')
      .find('gn-ui-previous-next-buttons')
      .should('not.exist')

    cy.step('should display links in a carousel')
    cy.viewport(375, 667)
    cy.get('@otherLinks').find('gn-ui-carousel').should('be.visible')
    cy.get('@otherLinks').find('gn-ui-block-list').should('not.exist')
    cy.step('should show pagination dots in carousel')
    cy.get('@otherLinks')
      .find('gn-ui-carousel gn-ui-pagination-dots > div')
      .should('be.visible')

    cy.step('should maintain link functionality in both layouts')
    // Test on mobile
    cy.viewport(375, 667)
    cy.get('@otherLinks')
      .find('gn-ui-external-link-card')
      .first()
      .find('a')
      .should('have.attr', 'href')
      .and('not.be.empty')

    //Test on desktop
    cy.viewport(1200, 800)
    cy.get('@otherLinks')
      .find('gn-ui-external-link-card')
      .first()
      .find('a')
      .should('have.attr', 'href')
      .and('not.be.empty')

    cy.step('should have external, API and internal links with one option')
    cy.get('datahub-record-otherlinks')
      .find('gn-ui-external-link-card')
      .should('have.length.gt', 0)
    cy.get('datahub-record-apis')
      .find('gn-ui-api-card')
      .should('have.length.gt', 0)

    cy.step('should not display carousel dot button for 4 link cards')
    cy.get('datahub-record-otherlinks')
      .find('.pagination-dot')
      .should('not.exist')

    cy.step('should not display carousel dot button for 2 API cards')
    cy.get('datahub-record-apis').find('.pagination-dot').should('not.exist')

    cy.step('should go to external link on click')
    cy.get('datahub-record-otherlinks')
      .find('gn-ui-external-link-card')
      .first()
      .children('a')
      .as('proviLink')

    cy.get('@proviLink')
      .invoke('attr', 'href')
      .should(
        'eql',
        'https://www.data.gouv.fr/fr/datasets/donnees-carroyees-a-200-m-sur-la-population/'
      )

    cy.step('should copy the API path on click')
    cy.window().then((win) =>
      cy.stub(win.navigator.clipboard, 'writeText').as('copyApiPath')
    )
    cy.get('datahub-record-apis')
      .find('gn-ui-copy-text-button')
      .find('button')
      .first()
      .click()
    cy.get('@copyApiPath')
      .its('firstCall.args.0')
      .invoke('toString')
      .should('eq', 'https://www.geo2france.fr/geoserver/insee/ows')

    // API cards
    cy.get('gn-ui-block-list gn-ui-api-card').eq(1).as('firstCard')

    cy.step('should display the open panel button')
    cy.get('@firstCard')
      .find('button')
      .children('ng-icon')
      .eq(1)
      .invoke('attr', 'name')
      .should('equal', 'iconoirSettings')

    cy.step('should open and close the panel on click on open panel button')
    cy.get('@firstCard').find('button').eq(1).click({ force: true })
    cy.get('gn-ui-record-api-form').should('be.visible')
    cy.get('@firstCard').find('button').eq(1).click()
    cy.get('gn-ui-record-api-form').should('not.be.visible')
  })

  it('should list the related records', () => {
    cy.visit('/dataset/a3774ef6-809d-4dd1-984f-9254f49cbd0a')

    cy.step('should display the related records')
    cy.get('datahub-record-internal-links')
      .find('gn-ui-internal-link-card')
      .should('have.length.gt', 0)

    cy.step('should display a similar related record')
    cy.get('datahub-record-internal-links')
      .find('gn-ui-internal-link-card')
      .first()
      .find('[data-cy="recordTitle"]')
      .should(
        'have.text',
        ` Metadata for E2E testing purpose. (this title is too long and should be cut, this title is too long and should be cut, this title is too long and should be cut, this title is too long and should be cut, this title is too long and should be cut) `
      )

    cy.step('should go to dataset on click')
    cy.get('datahub-record-internal-links')
      .find('gn-ui-internal-link-card')
      .first()
      .children('a')
      .as('proviLink')

    cy.get('@proviLink')
      .invoke('attr', 'href')
      .then((link) => {
        cy.get('@proviLink').click()
        cy.url().should('include', link)
      })

    // When there is no link
    cy.visit('/dataset/a3774ef6-809d-4dd1-984f-9254f49cbd0a')

    cy.step('should only display the no-link-error warning after loading')
    // wait for metadata info to show up
    cy.get('gn-ui-metadata-info').should('exist')
    // first, the block is not visible
    cy.get('[data-test="dataset-has-no-link-block"]').should('not.exist')
    // then the block shows up
    cy.get('[data-test="dataset-has-no-link-block"]').should('exist')
  })
})

it('should preview the file distributions by priority', () => {
  cy.visit('/dataset/n_tri_lill_inondable_s_059')
  cy.get('datahub-record-metadata')
    .find('[id="preview"]')
    .first()
    .as('previewSection')
  cy.get('@previewSection')
    .find('.mat-mdc-tab-labels')
    .children('div')
    .eq(2)
    .click()

  cy.step('should display the onlineResources by priority')
  cy.get('@previewSection')
    .find('gn-ui-dropdown-selector')
    .last()
    .openDropdown()
    .children('button')
    .then((options) => options.toArray().map((el) => el.innerText.trim()))
    .should('deep.eq', ['csv (csv)', 'json (json)', 'geojson (geojson)'])
})

it('should build a custom API request', () => {
  cy.visit('/dataset/accroche_velos')
  cy.get('gn-ui-block-list gn-ui-api-card').first().find('button').eq(1).click()
  cy.get('gn-ui-record-api-form').children('div').as('apiForm')
  cy.get('@apiForm').find('gn-ui-text-input').first().as('firstInput')
  cy.get('@apiForm').find('gn-ui-text-input').eq(1).as('secondInput')

  cy.step('should have request inputs')
  cy.get('@apiForm').find('gn-ui-text-input').should('have.length', 2)
  cy.get('@apiForm').find('gn-ui-dropdown-selector').should('have.length', 1)
  cy.get('@apiForm')
    .children('div')
    .first()
    .children('div')
    .first()
    .find('button')
    .should('have.length', 1)
  cy.get('@apiForm').find('gn-ui-copy-text-button').should('have.length', 1)

  cy.step('should change url on input change')
  cy.get('@apiForm')
    .find('gn-ui-copy-text-button')
    .find('input')
    .invoke('val')
    .then((url) => {
      cy.get('@firstInput').type('{selectAll}{backspace}54')
      cy.get('@apiForm')
        .find('gn-ui-copy-text-button')
        .find('input')
        .invoke('val')
        .should('not.eq', url)
        .and('include', '54')
    })

  cy.step('should set limit to zero on click on "All" button')
  cy.get('@firstInput').type('{selectAll}{backspace}54')
  cy.get('@apiForm').find('input[type="checkbox"]').check()
  cy.get('@firstInput').find('input').should('have.value', '')

  cy.step('should reset all 3 inputs and link on click')
  cy.get('@apiForm').find('input[type="checkbox"]').uncheck()
  cy.get('@firstInput').type('{selectAll}{backspace}54')

  cy.get('@secondInput').type('{selectAll}{backspace}87')

  cy.get('@apiForm').find('gn-ui-dropdown-selector').as('dropdown')
  cy.get('@dropdown').eq(0).selectDropdownOption('application/geo+json')

  cy.get('@apiForm')
    .find('gn-ui-copy-text-button')
    .find('input')
    .invoke('val')
    .should('include', 'f=geojson&limit=54&offset=87')

  cy.get('@apiForm').children('div').first().find('button').first().click()

  cy.get('@firstInput').find('input').should('have.value', '')
  cy.get('@secondInput').find('input').should('have.value', '')
  cy.get('@apiForm')
    .find('gn-ui-dropdown-selector')
    .find('button')
    .children('div')
    .should('have.text', ' JSON ')
  cy.get('@apiForm')
    .find('gn-ui-copy-text-button')
    .find('input')
    .invoke('val')
    .should('include', 'f=application%2Fjson&limit=-1')

  cy.step('should switch to other card url if card already open')
  cy.get('@apiForm')
    .find('gn-ui-copy-text-button')
    .find('input')
    .invoke('val')
    .then((url) => {
      cy.get('@firstInput').type('{selectAll}{backspace}54')
      cy.get('gn-ui-block-list gn-ui-api-card')
        .eq(1)
        .find('button')
        .eq(1)
        .click()
      cy.get('@apiForm')
        .find('gn-ui-copy-text-button')
        .find('input')
        .invoke('val')
        .should('not.eq', url)
    })

  cy.step('should close the panel on click')
  cy.get('gn-ui-record-api-form').prev().find('button').click()
  cy.get('gn-ui-record-api-form').should('not.be.visible')
})

it('should display an error when the record does not exist', () => {
  cy.visit('/dataset/xyz')

  cy.step('should display an error message')
  cy.get('gn-ui-error').should('exist')

  cy.get('meta[name="robots"]').should('have.attr', 'content', 'noindex')
})

it('should filter the downloads of the Géoplateforme', () => {
  const API_URL = 'https://data.geopf.fr/telechargement/resource/COMMUNES'
  const product = (zone: string) => ({
    id: `${API_URL}/COMMUNES_${zone}`,
    title: `COMMUNES_${zone}`,
    format: [{ term: 'SHP', label: 'SHP' }],
  })
  cy.intercept(
    { hostname: 'data.geopf.fr', pathname: '/telechargement/capabilities' },
    {
      data: {
        pagecount: 1,
        entry: [
          {
            id: API_URL,
            zone: [
              { term: 'D001', label: 'Ain' },
              { term: 'D002', label: 'Aisne' },
            ],
            format: [{ term: 'SHP', label: 'SHP' }],
            category: [{ term: 'LAMB93', label: 'Lambert 93' }],
          },
        ],
      },
    }
  )
  cy.intercept(`${API_URL}?*`, {
    totalentries: 60,
    entry: [product('D001'), product('D002')],
  })
  cy.intercept(`${API_URL}?*page=2*`, {
    totalentries: 60,
    entry: [product('D003')],
  })
  cy.intercept(`${API_URL}?*zone=D002*`, {
    totalentries: 1,
    entry: [product('D002')],
  })
  cy.intercept(`${API_URL}/*`, (req) =>
    req.reply({ entry: [{ link: [{ href: `${req.url}.7z` }] }] })
  )
  cy.intercept(
    'POST',
    '/geonetwork/srv/api/search/records/_search?bucket=bucket&relatedType=fcats*',
    (req) =>
      req.continue((res) =>
        res.body.hits.hits[0]?._source.link.push({
          protocol: 'WWW:DOWNLOAD-1.0-http--download',
          urlObject: { default: API_URL },
          nameObject: { default: 'Communes' },
        })
      )
  )
  cy.visit('/dataset/accroche_velos')
  cy.get('gn-ui-block-list gn-ui-api-card').first().find('button').eq(1).click()
  cy.get('gn-ui-gpf-api-dl').as('downloads')

  cy.step('should list the products')
  cy.get('@downloads')
    .find('gn-ui-gpf-api-dl-list-item')
    .should('have.length', 2)
    .first()
    .should('contain.text', 'COMMUNES_D001')
    .find(`a[href="${API_URL}/COMMUNES_D001.7z"]`)
    .should('exist')

  cy.step('should go to the next page')
  cy.get('@downloads').should('contain.text', '1/2')
  cy.get('@downloads').contains('button', 'Next').click()
  cy.get('@downloads').should('contain.text', '2/2')
  cy.get('@downloads')
    .find('gn-ui-gpf-api-dl-list-item')
    .should('have.length', 1)
    .and('contain.text', 'COMMUNES_D003')

  cy.step('should filter the products on a zone')
  cy.get('@downloads')
    .find('gn-ui-dropdown-selector')
    .first()
    .selectDropdownOption('D002')
  cy.get('@downloads').should('contain.text', '1/1')
  cy.get('@downloads')
    .find('gn-ui-gpf-api-dl-list-item')
    .should('have.length', 1)
    .and('contain.text', 'COMMUNES_D002')
})
