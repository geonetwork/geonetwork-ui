import 'cypress-real-events'

const stacCollectionId = 'sentinel2-l2a-sen2cor'
const stacCollectionUrl = new URL(
  `/collections/${stacCollectionId}`,
  'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr'
)
const stacItemDatetime = '2025-10-29T07:12:21.025Z'

function hasFootprintStroke(
  canvases: JQuery<HTMLCanvasElement>,
  color: [number, number, number],
  tolerance = 4
) {
  return canvases.toArray().some((canvas) => {
    const context = canvas.getContext('2d')
    if (!context || !canvas.width || !canvas.height) return false

    // The test footprints cross the horizontal centerline of the map.
    const { data } = context.getImageData(
      0,
      Math.floor(canvas.height / 2),
      canvas.width,
      1
    )
    for (let offset = 0; offset < data.length; offset += 4) {
      const matchesStroke = color.every(
        (channel, index) =>
          Math.abs(data[offset + index] - channel) <= tolerance
      )
      if (matchesStroke && data[offset + 3] >= 200) return true
    }
    return false
  })
}

beforeEach(() => {
  // TMS stubs
  cy.intercept(
    'GET',
    'https://data.geopf.fr/tms/la_ciotat_gpkg_21-05-2025_tms',
    {
      statusCode: 400,
    }
  )
  cy.intercept('GET', 'https://data.geopf.fr/tms/1.0.0/PLAN.IGN', {
    fixture: 'PLAN_IGN.xml',
  })

  // GEOSERVER stubs
  cy.intercept(
    'GET',
    '/geoserver/insee/ows?SERVICE=WMS&REQUEST=GetCapabilities',
    {
      fixture: 'insee-wms-getcapabilities.xml',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/ows?SERVICE=WFS&REQUEST=GetCapabilities',
    {
      fixture: 'insee-wfs-getcapabilities.xml',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&RESULTTYPE=hits&COUNT=1',
    {
      fixture: 'insee-wfs-table-hits.xml',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=application%2Fjson&PROPERTYNAME=oid%2Cidk%2Cmen%2Cmen_occ5%2Cpt_men_occ5&COUNT=10&SRSNAME=EPSG%3A4326',
    {
      fixture: 'insee-wfs-table-data.json',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=application%2Fjson&SRSNAME=EPSG%3A4326',
    {
      fixture: 'insee-wfs-table-data.json',
    }
  )
  //Note: The real WFS of this example responds with an error to this request due to a missing primary key in the table
  cy.intercept(
    'GET',
    'geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=application%2Fjson&PROPERTYNAME=oid%2Cidk%2Cmen%2Cmen_occ5%2Cpt_men_occ5&COUNT=10&SRSNAME=EPSG%3A4326&STARTINDEX=10',
    {
      fixture: 'insee-wfs-table-data-page2.json',
    }
  )
  cy.intercept(
    'GET',
    'geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=application%2Fjson&PROPERTYNAME=oid%2Cidk%2Cmen%2Cmen_occ5%2Cpt_men_occ5&COUNT=10&SRSNAME=EPSG%3A4326&SORTBY=idk+D',
    {
      fixture: 'insee-wfs-table-data-sort-idk.json',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/ows?REQUEST=GetMap&SERVICE=WMS&VERSION=1.3.0&FORMAT=image%2Fpng&STYLES=&TRANSPARENT=true&LAYERS=rectangles_200m_menage_erbm*',
    {
      fixture: 'insee-rectangles_200m_menage_erbm.png',
    }
  )
  cy.intercept(
    'GET',
    '/geoserver/insee/wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=insee%3Arectangles_200m_menage_erbm&OUTPUTFORMAT=csv',
    {
      fixture: 'insee-rectangles_200m_menage_erbm.csv',
    }
  )

  // OPENDATASOFT stub
  cy.intercept(
    'GET',
    '/explore/dataset/population-millesimee-communes-francaises/download?format=csv&timezone=Europe/Berlin&use_labels_for_header=false',
    {
      fixture: 'population-millesimee-communes-francaises.csv',
    }
  )

  // STAC stubs
  cy.intercept('GET', stacCollectionUrl.href, {
    body: {
      type: 'Collection',
      stac_version: '1.1.0',
      id: stacCollectionId,
      description: 'Sentinel-2 test collection',
      license: 'proprietary',
      extent: {
        spatial: { bbox: [[-66, -10, 28, 43]] },
        temporal: { interval: [['2016-01-02T10:54:42.030Z', stacItemDatetime]] },
      },
      links: [],
    },
  })
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12&datetime=2016-01-02T10%3A54%3A42.030Z%2F2025-10-29T07%3A12%3A21.025Z',
    {
      fixture: 'stac-items-page-1.json',
    }
  )
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12&datetime=2016-01-02T10%3A54%3A42.030Z%2F2025-10-29T07%3A12%3A21.025Z&token=next%3Asentinel2-l2a-sen2cor%3AS2C_20251024T074011025000Z_37MCT_0511_204a05c2af',
    {
      fixture: 'stac-items-page-2.json',
    }
  )
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12&datetime=2016-01-02T10%3A54%3A42.030Z%2F2025-10-29T07%3A12%3A21.025Z&token=prev%3Asentinel2-l2a-sen2cor%3AS2A_20251024T072221024000Z_38LNH_0511_c4fba6046c',
    {
      fixture: 'stac-items-page-1.json',
    }
  )
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12&datetime=2016-01-02T10%3A54%3A42.030Z%2F{2019-12-31T23,2020-01-01T00}%3A00%3A00.000Z',
    {
      fixture: 'stac-items-date-modified.json',
    }
  )
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12',
    {
      fixture: 'stac-items-no-date.json',
    }
  )
  cy.intercept(
    'GET',
    'https://stacapi-cdos.apps.okd.crocc.meso.umontpellier.fr/collections/sentinel2-l2a-sen2cor/items?limit=12&datetime={1989-12-31T23,1990-01-01T00}%3A00%3A00.000Z%2F{1994-12-31T23,1995-01-01T00}%3A00%3A00.000Z',
    {
      fixture: 'stac-items-empty.json',
    }
  )
})

describe('Preview section', () => {
  it('display & functions', () => {
    // Testing a dataset with TMS endpoint in error
    cy.visit('/dataset/zzz_nl_test_wfs_syth_la_ciotat')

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
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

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
      .eq(0)
      .click()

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
    cy.get('@previewSection').find('canvas').realClick()
    cy.get('@previewSection').find('gn-ui-feature-detail')

    // it should display the table with 10 rows
    cy.get('@tableTab').click()
    cy.get('@previewSection').find('gn-ui-data-table').should('be.visible')
    cy.get('@previewSection')
      .find('gn-ui-data-table')
      .find('table')
      .find('tbody')
      .children('tr')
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
    cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')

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
    cy.visit(`/dataset/${stacCollectionId}`)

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
      .should('not.contain', '[id="reset-filters-button"]')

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
      .find('#reset-filters-button')
      .click()

    // it should hide the reset button after reset
    cy.get('@previewSection')
      .find('gn-ui-stac-view')
      .should('not.contain', '#reset-filters-button')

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

  it('draws STAC footprints and links items to the browser from the record', () => {
    const itemId = 'scene 01+preview'
    const browserUrl =
      'https://stac-browser.example.test/collections/sentinel2-l2a-sen2cor'
    const itemUrl = `${browserUrl}/items/scene%2001%2Bpreview`
    const collectionStroke: [number, number, number] = [22, 128, 249]
    const highlightStroke: [number, number, number] = [235, 12, 12]
    const geojsonUrl = 'https://data.example.test/stac-preview.geojson'

    cy.intercept('GET', '/assets/configuration/default.toml', {
      fixture: 'config-without-default-basemap.toml',
    })

    // Give the STAC record a data source so both preview tabs are available.
    cy.intercept(
      'POST',
      '/geonetwork/srv/api/search/records/_search?bucket=bucket&relatedType=fcats&relatedType=hassources&relatedType=siblings&relatedType=associated',
      (request) => {
        request.continue((response) => {
          for (const { _source } of response.body.hits.hits) {
            if (_source.uuid !== stacCollectionId) continue
            _source.link.push(
              {
                name: 'Preview data',
                protocol: 'WWW:DOWNLOAD:application/geo+json',
                url: geojsonUrl,
              },
              {
                name: 'browser',
                protocol: 'WWW:LINK:STAC-BROWSER',
                url: browserUrl,
              }
            )
          }
        })
      }
    )
    cy.intercept('GET', geojsonUrl, {
      body: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: [
                [-86, -16],
                [48, 51],
              ],
            },
          },
        ],
      },
    })

    cy.intercept(
      {
        method: 'GET',
        hostname: stacCollectionUrl.hostname,
        pathname: `${stacCollectionUrl.pathname}/items`,
        query: { limit: '1' },
      },
      {
        body: {
          type: 'FeatureCollection',
          links: [{ rel: 'parent', href: stacCollectionUrl.pathname }],
          features: [],
        },
      }
    ).as('stacCollectionProbe')
    cy.intercept(
      {
        method: 'GET',
        hostname: stacCollectionUrl.hostname,
        pathname: `${stacCollectionUrl.pathname}/items`,
        query: { limit: '12' },
      },
      {
        body: {
          type: 'FeatureCollection',
          links: [{ rel: 'parent', href: stacCollectionUrl.href }],
          features: [
            {
              type: 'Feature',
              stac_version: '1.1.0',
              id: itemId,
              collection: stacCollectionId,
              bbox: [-25, 10, -10, 30],
              geometry: {
                type: 'Polygon',
                coordinates: [
                  [
                    [-25, 10],
                    [-10, 10],
                    [-10, 30],
                    [-25, 30],
                    [-25, 10],
                  ],
                ],
              },
              properties: { datetime: stacItemDatetime },
              assets: {},
              links: [],
            },
          ],
        },
      }
    )
    cy.visit(`/dataset/${stacCollectionId}`, {
      onBeforeLoad(window) {
        cy.stub(window, 'open').as('openStacItem')
      },
    })
    cy.get('#preview').contains('[role="tab"]', /^Map$/).click()
    cy.wait('@stacCollectionProbe')
    cy.get('#preview gn-ui-map-view gn-ui-map-container')
      .find('canvas')
      .should((canvases) => {
        expect(hasFootprintStroke(canvases, collectionStroke), 'collection').to.be
          .true
      })

    cy.get('#preview')
      .contains('[role="tab"]', /^STAC$/)
      .click()
    cy.get('[data-cy="stac-item-card"]')
      .as('stacItemCard')
      .should('be.visible')
      .and('contain.text', itemId)
      .and(($card) => {
        expect($card).to.have.attr('href', itemUrl)
        expect($card).to.have.attr('target', '_blank')
        expect($card).to.have.attr('rel', 'noopener')
      })

    cy.get('#preview gn-ui-stac-view gn-ui-map-container')
      .should('be.visible')
      .as('stacMap')
    cy.get('@stacMap').find('canvas').should((canvases) => {
      expect(hasFootprintStroke(canvases, collectionStroke), 'collection').to.be
        .true
      expect(hasFootprintStroke(canvases, [253, 100, 18]), 'item').to.equal(true)
    })

    // Allow for the translucent highlight being composited over the item stroke.
    cy.get('@stacItemCard').trigger('mouseenter')
    cy.get('@stacMap').find('canvas').should((canvases) => {
      expect(hasFootprintStroke(canvases, highlightStroke, 18), 'highlight').to
        .equal(true)
    })
    cy.get('@stacItemCard').trigger('mouseleave')
    cy.get('@stacMap').find('canvas').should((canvases) => {
      expect(hasFootprintStroke(canvases, highlightStroke, 18), 'highlight').to
        .equal(false)
    })

    cy.get('@stacMap').find('.ol-viewport').realClick()
    cy.get('@openStacItem').should(
      'have.been.calledOnceWithExactly',
      itemUrl,
      '_blank',
      'noopener'
    )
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
    before(() => {
      // delete existing dataviz config
      cy.login()
      cy.getCookie('XSRF-TOKEN')
        .its('value')
        .then(function (token) {
          cy.request({
            url: `/geonetwork/srv/api/records/zzz_nl_test_wfs_syth_la_ciotat/attachments/datavizConfig.json`,
            method: 'DELETE',
            headers: {
              'X-XSRF-TOKEN': token,
            },
            failOnStatusCode: false, // the request will return a 404 if no dataviz config saved; simply ignore it
          })
          cy.request({
            url: `/geonetwork/srv/api/records/04bcec79-5b25-4b16-b635-73115f7456e4/attachments/datavizConfig.json`,
            method: 'DELETE',
            headers: {
              'X-XSRF-TOKEN': token,
            },
            failOnStatusCode: false,
          })
        })
      cy.signOut()
    })

    it('should allow saving and using a dataviz config', () => {
      cy.visit('/dataset/zzz_nl_test_wfs_syth_la_ciotat')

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
      cy.visit('/dataset/zzz_nl_test_wfs_syth_la_ciotat')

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
      cy.intercept({
        method: 'POST',
        pathname: '**/records/*/attachments',
      }).as('saveConfig')
      cy.get('@configTab').find('gn-ui-button').click()
      cy.wait('@saveConfig')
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
      cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')
      cy.get('@tableTab').click()
      cy.get('@configTab').find('gn-ui-button').click()
      cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')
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
      cy.get('@drop').eq(0).as('chartTypeDropdown')
      cy.get('@chartTypeDropdown').selectDropdownOption('pie')
      cy.get('@drop').eq(2).as('chartXDropdown')
      cy.get('@chartXDropdown').selectDropdownOption('men')
      cy.get('@drop').eq(3).as('chartAggDropdown')
      cy.get('@chartAggDropdown').selectDropdownOption('average')
      cy.get('@configTab').find('gn-ui-button').click()
      cy.visit('/dataset/04bcec79-5b25-4b16-b635-73115f7456e4')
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
      cy.visit('/dataset/zzz_nl_test_wfs_syth_la_ciotat')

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
