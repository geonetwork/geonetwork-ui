import { stubInseeServices } from '../../../../../tools/e2e/stubs'

const TMS_RECORD = 'zzz_nl_test_wfs_syth_la_ciotat'
const INSEE_RECORD = '04bcec79-5b25-4b16-b635-73115f7456e4'

beforeEach(() => {
  // delete the dataviz configs which may have been saved by a previous run
  cy.login()
  cy.deleteAttachment(TMS_RECORD, 'datavizConfig.json')
  cy.deleteAttachment(INSEE_RECORD, 'datavizConfig.json')
  cy.signOut()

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

describe('Preview section', () => {
  it('display & functions', () => {
    // Testing a dataset with TMS endpoint in error
    cy.visit(`/dataset/${TMS_RECORD}`)

    cy.get('datahub-record-metadata')
      .find('[id="preview"]')
      .first()
      .as('previewSection')

    // forcefully return to the first source in error
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .eq(0)
      .click()

    // it should show the map and display an error message
    cy.get('gn-ui-map-container').should('exist')
    cy.get('gn-ui-popup-alert').should('be.visible')

    // it should have API links
    cy.get('datahub-record-apis')
      .find('gn-ui-api-card')
      .should('have.length.gt', 0)

    // Testing a dataset for default behavior on preview section
    cy.visit(`/dataset/${INSEE_RECORD}`)

    cy.get('datahub-record-metadata')
      .find('[id="preview"]')
      .first()
      .as('previewSection')
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(1)
      .as('mapTab')
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(2)
      .as('tableTab')
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(3)
      .as('chartTab')

    // it should display the tabs
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .should('have.length', 4)

    // it should display the dataset dropdown with 2 options
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .should('have.length', 2)
    cy.clickOnBody()

    // it checks if style selector is disabled when only one style is available
    cy.get('@previewSection')
      .find('gn-ui-dropdown-selector')
      .eq(1)
      .should('exist')
      .should('have.attr', 'ng-reflect-disabled', 'true')

    // Source under the max features limit

    // it should display the map and the legend
    cy.get('@previewSection').find('gn-ui-map-container').should('be.visible')
    cy.get('@previewSection').find('gn-ui-map-legend').should('be.visible')

    // MAP : should open a popup on layer click
    cy.get('@previewSection').find('canvas').click()
    cy.get('@previewSection')
      .find('gn-ui-feature-detail')
      .should('be.visible')
      .and('contain.text', 'N15020E19137')

    // it should display the table with 10 rows
    cy.get('@tableTab').click()
    cy.get('@previewSection').find('gn-ui-data-table').should('be.visible')
    cy.get('@previewSection')
      .find('gn-ui-data-table')
      .find('table')
      .find('tbody')
      .children('tr', { timeout: 15000 }) // DuckDB is loaded first
      .should('have.length', 10)
    cy.screenshot({ capture: 'fullPage' })

    // it should display the chart & dropdowns
    cy.get('@chartTab').click()
    cy.get('@previewSection').find('gn-ui-chart').should('not.match', ':empty')
    cy.get('@previewSection')
      .find('gn-ui-chart-view')
      .find('gn-ui-dropdown-selector')
      .filter(':visible')
      .as('drop')
    cy.get('@drop').should('have.length', 4)
    cy.screenshot({ capture: 'fullPage' })

    // TABLE
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(2)
      .click()
    cy.get('@previewSection').find('gn-ui-data-table').find('table').as('table')

    // TABLE sort: should sort the table on column click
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

    // TABLE pagination: should display 10 rows with different data when clicking next page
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

    // CHART : should change the chart on options change
    cy.get('@previewSection')
      .find('.mat-mdc-tab-labels')
      .children('div')
      .eq(3)
      .click()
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
      .invoke('attr', 'ng-reflect-type')
      .should('include', 'pie')
    cy.get('@previewSection')
      .find('gn-ui-chart')
      .invoke('attr', 'ng-reflect-value-property')
      .should('include', 'average(men)')

    // WFS over the max features limit

    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-with-max-features.toml',
    })
    cy.visit(`/dataset/${INSEE_RECORD}`)

    // it should not show the map and chart previews and display an error message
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

    // it should still show the table preview
    cy.get('@tableTab').click()
    cy.get('gn-ui-data-table').should('be.visible')
    cy.get('gn-ui-popup-alert').should('not.be.visible')

    // it should display the sharing options
    cy.get('gn-ui-data-view-share').should('be.visible')
  })

  it('STAC tab with temporal extent metadata', () => {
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

    // it should display the STAC view component
    cy.get('@previewSection').find('gn-ui-stac-view').should('be.visible')

    // it should have date pickers for start and end dates
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('gn-ui-date-picker')
      .should('have.length', 2)

    // it should not show reset button initially (no modifications yet)
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('not.exist')

    // it should display initial 12 items
    cy.get('@stacItems').should('have.length', 12)

    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    // it should have previous button disabled on first page
    cy.get('@previousPageButton').should('have.attr', 'disabled')

    // Navigate to next page
    cy.get('@nextPageButton').click()

    // it should display 12 items on page 2
    cy.get('@stacItems').should('have.length', 12)

    // it should display items from second page
    cy.get('@firstItemId').should('have.text', secondPageId)
    cy.get('@firstItemDate').should('have.text', secondPageDate)

    // Go back to page 1
    cy.get('@previousPageButton').click()

    // it should display 12 items on page 1
    cy.get('@stacItems').should('have.length', 12)

    // it should display items from first page again
    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    // Modify the end date
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#end-date-picker')
      .find('input')
      .type('{selectall}{del}2020-01-01{enter}')

    // it should display items corresponding to the new date range
    cy.get('@firstItemId').should('have.text', modifiedDateId)
    cy.get('@firstItemDate').should('have.text', modifiedDateDate)

    // it should show the reset button after modification
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('be.visible')

    // Click reset button
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button button')
      .click()

    // it should hide the reset button after reset
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#reset-filters-button')
      .should('not.exist')

    // it should display the initial items again
    cy.get('@firstItemId').should('have.text', initialId)
    cy.get('@firstItemDate').should('have.text', initialDate)

    // Choose date span without results
    cy.get('@startDatePicker').clear()
    cy.get('@startDatePicker').type('1990-01-01{enter}')
    cy.get('@endDatePicker').clear()
    cy.get('@endDatePicker').type('1995-01-01{enter}')

    // it should show a second reset button instead of results
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .find('#no-results-button')
      .should('be.visible')
    // Delete start and end dates
    cy.get('@startDatePicker').clear()
    cy.get('@startDatePicker').type('{enter}')
    cy.get('@endDatePicker').clear()
    cy.get('@endDatePicker').type('{enter}')

    // it should display 12 items
    cy.get('@stacItems').should('have.length', 12)

    // it should display items corresponding to no new date range filter
    cy.get('@firstItemId').should('have.text', noDateId)
    cy.get('@firstItemDate').should('have.text', noDateDate)
  })

  // skip for now as modifying dump on my side breaks all tests on GN 4.2.2
  it.skip('restricted access', () => {
    cy.visit('dataset/e27e7006-fdf9-4004-b6c5-af2a5a5c025c')

    // MAP: should display the access restriction message for WMS and WFS
    cy.get('@mapTab').click()
    // WMS
    cy.get('gn-ui-popup-alert')
      .should('be.visible')
      .should('have.text', 'Access to this resource is restricted')
    // WFS
    cy.get('gn-ui-dropdown-selector')
      .eq(0)
      .openDropdown()
      .children('button')
      .eq(1)
      .click()
    cy.get('gn-ui-popup-alert')
      .should('be.visible')
      .should('have.text', 'Access to this resource is restricted')

    // TABLE: should display the access restriction message for WFS
    cy.get('@tableTab').click()
    cy.get('gn-ui-popup-alert')
      .should('be.visible')
      .should('have.text', 'Access to this resource is restricted')

    // CHART: should display the access restriction message for WFS
    cy.get('@chartTab').click()
    cy.get('gn-ui-popup-alert')
      .should('be.visible')
      .should('have.text', 'Access to this resource is restricted')
  })

  describe('Dataviz configuration', () => {
    const saveConfig = () => {
      cy.intercept({
        method: 'POST',
        pathname: '**/records/*/attachments',
      }).as('saveConfig')
      cy.get('@configTab').find('gn-ui-button').click()
      cy.wait('@saveConfig')
    }

    it('should allow saving and using a dataviz config', () => {
      cy.visit(`/dataset/${TMS_RECORD}`)

      cy.get('datahub-record-metadata')
        .find('[id="preview"]')
        .first()
        .as('previewSection')
      cy.get('@previewSection')
        .find('.mat-mdc-tab-labels')
        .children('div')
        .eq(0)
        .as('configTab')
      cy.get('@previewSection')
        .find('.mat-mdc-tab-labels')
        .children('div')
        .eq(1)
        .as('mapTab')
      cy.get('@previewSection')
        .find('.mat-mdc-tab-labels')
        .children('div')
        .eq(2)
        .as('tableTab')
      cy.get('@previewSection')
        .find('.mat-mdc-tab-labels')
        .children('div')
        .eq(3)
        .as('chartTab')

      // it should NOT show the config saving btn when logged out
      cy.get('@configTab').find('gn-ui-button').should('not.exist')

      // it allows saving a dataviz config when logged in as admin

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

      // it should show the config saving btn
      cy.get('@configTab')
        .find('gn-ui-button')
        .should('have.text', 'Set as default preview')

      // it should save and use a map config with TMS styles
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
      cy.get('@styleDropdown').should(
        'not.have.attr',
        'ng-reflect-disabled',
        'true'
      )
      cy.get('@styleDropdown').selectDropdownOption('4')
      saveConfig()
      cy.reload()

      cy.get('@mapTab').invoke('attr', 'aria-selected').should('eq', 'true')
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(0)
        .invoke('attr', 'ng-reflect-selected')
        .should('include', 'Plan IGN Tuiles vectorielles')
      cy.get('@previewSection')
        .find('gn-ui-dropdown-selector')
        .eq(1)
        .invoke('attr', 'ng-reflect-selected')
        .should('eq', '4')

      // it should save and use a table config
      cy.visit(`/dataset/${INSEE_RECORD}`)
      cy.get('@tableTab').click()
      cy.get('@previewSection').find('gn-ui-data-table').should('be.visible')
      saveConfig()
      cy.visit(`/dataset/${INSEE_RECORD}`)
      cy.get('@tableTab').invoke('attr', 'aria-selected').should('eq', 'true')

      // it should save and use a chart config with custom props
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
        .invoke('attr', 'ng-reflect-type')
        .should('include', 'pie')
      cy.get('@previewSection')
        .find('gn-ui-chart')
        .invoke('attr', 'ng-reflect-value-property')
        .should('include', 'average(men)')

      // it should ignore the config and select the first link of view when config points to map layer but layer has been removed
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
        .should('exist')
        .should('have.attr', 'ng-reflect-disabled', 'true')
    })
  })
})
