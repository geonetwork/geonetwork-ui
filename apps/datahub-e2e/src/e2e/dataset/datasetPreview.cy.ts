import { stubInseeServices } from '../../../../../tools/e2e/stubs'

const TMS_RECORD = 'zzz_nl_test_wfs_syth_la_ciotat'
const INSEE_RECORD = '04bcec79-5b25-4b16-b635-73115f7456e4'

const deleteSavedConfigs = () => {
  cy.login()
  cy.deleteAttachment(TMS_RECORD, 'datavizConfig.json')
  cy.deleteAttachment(INSEE_RECORD, 'datavizConfig.json')
  cy.signOut()
}

// the saved configurations would change the previews in the other specs
after(deleteSavedConfigs)

beforeEach(() => {
  deleteSavedConfigs() // a previous run may have been interrupted

  // TMS stubs
  cy.intercept(
    'GET',
    'https://data.geopf.fr/tms/la_ciotat_gpkg_21-05-2025_tms',
    {
      statusCode: 400,
    }
  )
  cy.intercept(
    { hostname: 'data.geopf.fr', pathname: '/tms/1.0.0' },
    {
      fixture: 'geopf-tms-capabilities.xml',
    }
  )
  cy.intercept(
    { hostname: 'data.geopf.fr', pathname: '/tms/1.0.0/PLAN.IGN' },
    {
      fixture: 'PLAN_IGN.xml',
    }
  )

  stubInseeServices()

  // OPENDATASOFT stub
  cy.intercept(
    'GET',
    '/explore/dataset/population-millesimee-communes-francaises/download?format=csv&timezone=Europe/Berlin&use_labels_for_header=false',
    {
      fixture: 'population-millesimee-communes-francaises.csv',
    }
  )

  // STAC stubs; the last matching stub is used
  const stubStacItems = (query: Record<string, RegExp>, fixture: string) =>
    cy.intercept(
      { pathname: '/collections/sentinel2-l2a-sen2cor/items', query },
      { fixture }
    )
  const recordExtent = /^2016-01-02T10.*\/2025-10-29T07/
  stubStacItems({}, 'stac-items-no-date.json')
  stubStacItems({ datetime: recordExtent }, 'stac-items-page-1.json')
  stubStacItems(
    { datetime: recordExtent, token: /^next:/ },
    'stac-items-page-2.json'
  )
  // the dates are in the timezone of the browser
  stubStacItems(
    { datetime: /^2016-01-02T10.*\/(2019-12-31|2020-01-01)/ },
    'stac-items-date-modified.json'
  )
  stubStacItems(
    { datetime: /^(1989-12-31|1990-01-01).*\/(1994-12-31|1995-01-01)/ },
    'stac-items-empty.json'
  )
})

describe('dataset: preview', () => {
  const visitDatasetPreview = (uuid: string) => {
    cy.visit(`/dataset/${uuid}`)
    cy.get('datahub-record-metadata')
      .find('[id="preview"]')
      .first()
      .as('previewSection')
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .as('tabs')
    cy.get('@tabs').eq(0).as('configTab')
    cy.get('@tabs').eq(1).as('mapTab')
    cy.get('@tabs').eq(2).as('tableTab')
    cy.get('@tabs').eq(3).as('chartTab')
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .as('sourceDropdown')
  }

  it('should show an error when the service of the map is not available', () => {
    visitDatasetPreview(TMS_RECORD)

    // forcefully return to the first source in error
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .eq(0)
      .click()

    cy.step('should show the map and display an error message')
    cy.get('gn-ui-map-container').should('exist')
    cy.get('gn-ui-popup-alert').should('be.visible')

    cy.step('should have API links')
    cy.get('datahub-record-apis')
      .find('gn-ui-api-card')
      .should('have.length.gt', 0)
  })

  it('should preview a dataset as a map, a table and a chart', () => {
    visitDatasetPreview(INSEE_RECORD)

    cy.step('should display the tabs')
    cy.get('@tabs').should('have.length', 4)

    cy.step('should display the dataset dropdown with 2 options')
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .should('have.length', 2)
    cy.clickOnBody()

    cy.step('should disable the style selector when there is only one style')
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(1)
      .find('button')
      .should('be.disabled')

    cy.step('should display the map and the legend')
    cy.get('@previewSection').find('gn-ui-map-container').should('be.visible')
    cy.get('@previewSection').find('gn-ui-map-legend').should('be.visible')

    cy.step('should open a popup on layer click')
    cy.get('@previewSection').find('canvas').click()
    cy.get('@previewSection')
      .find('gn-ui-feature-detail')
      .should('be.visible')
      .and('contain.text', 'N15020E19137')

    cy.step('should display the table with 10 rows')
    cy.get('@tableTab').click()
    cy.get('@previewSection').find('gn-ui-data-table').should('be.visible')
    cy.get('@previewSection')
      .find('gn-ui-data-table')
      .find('table')
      .find('tbody')
      .children('tr', { timeout: 15000 }) // DuckDB is loaded first
      .should('have.length', 10)

    cy.step('should display the chart & dropdowns')
    cy.get('@chartTab').click()
    cy.get('@previewSection').find('gn-ui-chart').should('not.match', ':empty')
    cy.get('@previewSection')
      .find('gn-ui-chart-view')
      .find('gn-ui-dropdown-selector')
      .filter(':visible')
      .as('drop')
    cy.get('@drop').should('have.length', 4)

    cy.get('@tableTab').click()
    cy.get('@previewSection').find('gn-ui-data-table').find('table').as('table')

    cy.step('should sort the table on column click')
    cy.get('@table').find('th').eq(1).click()
    cy.get('@table')
      .find('td')
      .eq(1)
      .invoke('text')
      .then((firstValue) => {
        cy.get('@table').find('th').eq(1).click()
        cy.get('@table')
          .find('td')
          .eq(1)
          .invoke('text')
          .should('not.eq', firstValue)
      })

    cy.step('should display other rows on next page click')
    cy.get('@previewSection').find('mat-paginator').as('pagination')
    cy.get('@table')
      .find('td')
      .eq(1)
      .invoke('text')
      .then((firstValue) => {
        cy.get('@pagination').find('button').eq(2).click()
        cy.get('@table')
          .find('td')
          .eq(1)
          .invoke('text')
          .should('not.eq', firstValue)
        cy.get('@table').find('tbody').children('tr').should('have.length', 10)
      })

    cy.step('should change the chart on options change')
    cy.get('@chartTab').click()
    cy.get('@previewSection')
      .find('gn-ui-chart-view')
      .find('gn-ui-dropdown-selector')
      .filter(':visible')
      .as('drop')
    cy.get('@drop').should('have.length', 4)
    cy.get('@drop').eq(0).as('chartTypeDropdown')
    cy.get('@chartTypeDropdown').selectDropdownOption('pie')
    cy.get('@drop').eq(2).as('chartXDropdown')
    cy.get('@chartXDropdown').selectDropdownOption('men')
    cy.get('@drop').eq(3).as('chartAggDropdown')
    cy.get('@chartAggDropdown').selectDropdownOption('average')
    cy.get('@previewSection')
      .find('gn-ui-chart')
      .invoke('attr', 'data-cy-type')
      .should('include', 'pie')
    cy.get('@previewSection')
      .find('gn-ui-chart')
      .invoke('attr', 'data-cy-value')
      .should('include', 'average(men)')
  })

  it('should only preview the table when there are too many features', () => {
    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-max-features.toml',
    })
    visitDatasetPreview(INSEE_RECORD)

    cy.step(
      'should not show the map and chart previews and display an error message'
    )
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .eq(1)
      .click()
    cy.get('gn-ui-map-container').should('not.exist')
    cy.get('gn-ui-popup-alert').should('be.visible')
    // even when switching back to a working source before switching to the chart view
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .eq(0)
      .click()
    cy.get('@chartTab').click()
    cy.get('gn-ui-chart').should('not.exist')
    cy.get('gn-ui-popup-alert').should('be.visible')

    cy.step('should still show the table preview')
    cy.get('@tableTab').click()
    cy.get('gn-ui-data-table').should('be.visible')
    cy.get('gn-ui-popup-alert').should('not.be.visible')

    cy.step('should display the sharing options')
    cy.get('gn-ui-data-view-share').should('be.visible')
  })

  it('should browse and filter the items of a STAC API', () => {
    const initialId = ' S2C_20251029T071221025000Z_38LQH_0511_afbd406add '
    const initialDate = '2025-10-29T07:12:21.025000Z'

    const secondPageId = ' S2A_20251024T072221024000Z_38LNH_0511_c4fba6046c '
    const secondPageDate = '2025-10-24T07:22:21.024000Z'

    const modifiedDateId = ' S2B_20191231T103339024Z_32ULV_0500_acd8ae09db '
    const modifiedDateDate = '2019-12-31T10:33:39.024000Z'

    const noDateId = ' S2A_20251112T073151024000Z_37MCT_0511_06485b683a '
    const noDateDate = '2025-11-12T07:31:51.024000Z'

    // Visit a dataset with STAC links and temporal extents
    cy.visit('/dataset/sentinel2-l2a-sen2cor')

    // aliases
    cy.get('datahub-record-metadata')
      .find('[id="preview"]')
      .first()
      .as('previewSection')
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(4)
      .as('stacTab')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('gn-ui-previous-next-buttons')
      .find('button')
      .eq(1)
      .as('nextPageButton')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('gn-ui-previous-next-buttons')
      .find('button')
      .eq(0)
      .as('previousPageButton')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('[data-cy="stac-item-card"]')
      .as('stacItems')
    cy.get('@stacItems').first().find('h2').as('firstItemId')
    cy.get('@stacItems').first().find('p').as('firstItemDate')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#start-date-picker')
      .find('input')
      .as('startDatePicker')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#end-date-picker')
      .find('input')
      .as('endDatePicker')

    // Click on STAC tab
    cy.get('@stacTab').click()

    cy.step('should display the STAC view component')
    cy.get('@previewSection').find('gn-ui-stac-view').should('be.visible')

    cy.step('should have date pickers for start and end dates')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('gn-ui-date-picker')
      .should('have.length', 2)

    cy.step('should not show reset button initially (no modifications yet)')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('not.exist')

    cy.step('should display initial 12 items')
    cy.get('@stacItems').should('have.length', 12)

    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    cy.step('should have previous button disabled on first page')
    cy.get('@previousPageButton').should('have.attr', 'disabled')

    // Navigate to next page
    cy.get('@nextPageButton').click()

    cy.step('should display 12 items on page 2')
    cy.get('@stacItems').should('have.length', 12)

    cy.step('should display items from second page')
    cy.get('@firstItemId').should('have.text', secondPageId)
    cy.get('@firstItemDate').should('have.text', secondPageDate)

    // Go back to page 1
    cy.get('@previousPageButton').click()

    cy.step('should display 12 items on page 1')
    cy.get('@stacItems').should('have.length', 12)

    cy.step('should display items from first page again')
    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    // Modify the end date
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#end-date-picker')
      .find('input')
      .type('{selectall}{del}2020-01-01{enter}')

    cy.step('should display items corresponding to the new date range')
    cy.get('@firstItemId').should('have.text', modifiedDateId)
    cy.get('@firstItemDate').should('have.text', modifiedDateDate)

    cy.step('should show the reset button after modification')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('be.visible')

    // Click reset button
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button button')
      .click()

    cy.step('should hide the reset button after reset')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('not.exist')

    cy.step('should display the initial items again')
    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    // Choose date span without results
    cy.get('@startDatePicker').clear()
    cy.get('@startDatePicker').type('1990-01-01{enter}')
    cy.get('@endDatePicker').clear()
    cy.get('@endDatePicker').type('1995-01-01{enter}')

    cy.step('should show a second reset button instead of results')
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#no-results-button')
      .should('be.visible')
    // Delete start and end dates
    cy.get('@startDatePicker').clear()
    cy.get('@startDatePicker').type('{enter}')
    cy.get('@endDatePicker').clear()
    cy.get('@endDatePicker').type('{enter}')

    cy.step('should display 12 items')
    cy.get('@stacItems').should('have.length', 12)

    cy.step('should display items corresponding to no new date range filter')
    cy.get('@firstItemId').should('have.text', noDateId)
    cy.get('@firstItemDate').should('have.text', noDateDate)
  })

  it('should display a message when the access is restricted', () => {
    // no record of the catalog has a restricted service
    cy.intercept(
      'POST',
      '/geonetwork/srv/api/search/records/_search?bucket=bucket&relatedType=fcats*',
      (req) =>
        req.continue((res) =>
          res.body.hits.hits[0]?._source.link
            .filter(({ protocol }) => protocol.startsWith('OGC:'))
            .forEach((link) => {
              link.descriptionObject = {
                ...link.descriptionObject, // not indexed by GeoNetwork 4.2.2
                link: 'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_RestrictionCode_restricted',
              }
            })
        )
    )
    visitDatasetPreview(INSEE_RECORD)
    const shouldBeRestricted = () =>
      cy
        .get('@previewSection')
        .find('gn-ui-popup-alert')
        .filter(':visible')
        .should('contain.text', 'Access to this resource is restricted')

    cy.get('@mapTab').click()
    shouldBeRestricted()
    cy.get('@tableTab').click()
    shouldBeRestricted()
    cy.get('@chartTab').click()
    shouldBeRestricted()
  })

  describe('saved configuration', () => {
    const saveConfig = () => {
      cy.intercept({
        method: 'POST',
        pathname: '**/records/*/attachments',
        times: 1, // each call should wait for its own request
      }).as('saveConfig')
      cy.get('@configTab').find('gn-ui-button').click()
      cy.wait('@saveConfig')
    }

    it('should save the preview as an admin and use it afterwards', () => {
      visitDatasetPreview(TMS_RECORD)

      cy.step('should NOT show the config saving btn when logged out')
      cy.get('@configTab').find('gn-ui-button').should('not.exist')

      cy.step('should allow saving a dataviz config when logged in as admin')

      // saving+reading a JSON attachment fails on 4.2.14 and above
      cy.geonetworkVersionMatches('>=4.2.14 <4.2.99').then(
        function (jsonAttachmentBug) {
          if (jsonAttachmentBug) {
            this.skip()
          }
        }
      )

      cy.login()
      cy.visit(`/dataset/${TMS_RECORD}`)

      cy.step('should show the config saving btn')
      cy.get('@configTab')
        .find('gn-ui-button')
        .should('have.text', 'Set as default preview')

      cy.step('should save and use a map config with TMS styles')
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(0)
        .as('layerDropdown')
      cy.get('@layerDropdown').selectDropdownOption(
        'Plan IGN Tuiles vectorielles (TMS)-https://data.geopf.fr/tms/1.0.0'
      )
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(1)
        .as('styleDropdown')
      cy.get('@styleDropdown').find('button').should('be.enabled')
      cy.get('@styleDropdown').selectDropdownOption('4')
      cy.get('@styleDropdown')
        .invoke('text')
        .as('selectedStyle', { type: 'static' })
      saveConfig()
      cy.reload()

      cy.get('@mapTab').invoke('attr', 'aria-selected').should('eq', 'true')
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(0)
        .should('contain.text', 'Plan IGN Tuiles vectorielles')
      cy.get<string>('@selectedStyle').then((selectedStyle) =>
        cy.get('@styleDropdown').should('have.text', selectedStyle)
      )

      cy.step('should save and use a table config')
      cy.visit(`/dataset/${INSEE_RECORD}`)
      cy.get('@tableTab').click()
      cy.get('@previewSection').find('gn-ui-data-table').should('be.visible')
      saveConfig()
      cy.visit(`/dataset/${INSEE_RECORD}`)
      cy.get('@tableTab').invoke('attr', 'aria-selected').should('eq', 'true')

      cy.step('should save and use a chart config with custom props')
      cy.get('@chartTab').click()
      // everytime a dropdown option is selected the tab goes back to table view in e2e tests
      cy.get('@chartTab').click()
      cy.get('@previewSection')
        .find('gn-ui-chart-view')
        .find('gn-ui-dropdown-selector')
        .filter(':visible')
        .as('drop')
      // one of them is only displayed once the data is loaded
      cy.get('@drop', { timeout: 15000 }).should('have.length', 4)
      cy.get('@drop').eq(0).as('chartTypeDropdown')
      cy.get('@chartTypeDropdown').selectDropdownOption('pie')
      cy.get('@drop').eq(2).as('chartXDropdown')
      cy.get('@chartXDropdown').selectDropdownOption('men')
      cy.get('@drop').eq(3).as('chartAggDropdown')
      cy.get('@chartAggDropdown').selectDropdownOption('average')
      saveConfig()
      cy.visit(`/dataset/${INSEE_RECORD}`)
      cy.get('@chartTab').invoke('attr', 'aria-selected').should('eq', 'true')
      cy.get('@previewSection')
        .find('gn-ui-chart')
        .invoke('attr', 'data-cy-type')
        .should('include', 'pie')
      cy.get('@previewSection')
        .find('gn-ui-chart')
        .invoke('attr', 'data-cy-value')
        .should('include', 'average(men)')

      cy.step(
        'should ignore the config and select the first link of view when config points to map layer but layer has been removed'
      )
      cy.intercept(
        'POST',
        '/geonetwork/srv/api/search/records/_search?bucket=bucket&relatedType=fcats&relatedType=hassources&relatedType=siblings&relatedType=associated',
        {
          fixture: 'tms-record-source-removed.json',
        }
      )
      cy.visit(`/dataset/${TMS_RECORD}`)

      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(0)
        .invoke('text')
        .should('include', 'la_ciotat')
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(1)
        .find('button')
        .should('be.disabled')
    })
  })
})
