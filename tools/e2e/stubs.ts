/**
 * Stubs the WMS and WFS of the INSEE dataset ("rectangles_200m_menage_erbm").
 * The "insee-*" fixtures should be present in the application which uses this,
 * as Cypress does not allow reading them from another folder.
 *
 * Note: only the parameters which make a difference are matched; a stub matching
 * the full URL is silently ignored as soon as the application adds a parameter.
 */
export function stubInseeServices() {
  // WMS
  const stubWms = (request: string, fixture: string) =>
    cy.intercept(
      {
        pathname: '/geoserver/insee/ows',
        query: { SERVICE: 'WMS', REQUEST: request },
      },
      { fixture }
    )
  stubWms('GetCapabilities', 'insee-wms-getcapabilities.xml')
  stubWms('GetMap', 'insee-rectangles_200m_menage_erbm.png')
  stubWms('GetFeatureInfo', 'insee-wms-getfeatureinfo.json')

  // WFS; the last matching stub is used, so the most specific ones come last
  cy.intercept(
    {
      pathname: '/geoserver/insee/ows',
      query: { SERVICE: 'WFS', REQUEST: 'GetCapabilities' },
    },
    { fixture: 'insee-wfs-getcapabilities.xml' }
  )
  const stubWfs = (query: Record<string, string>, fixture: string) =>
    cy.intercept({ pathname: '/geoserver/insee/wfs', query }, { fixture })
  stubWfs(
    { REQUEST: 'DescribeFeatureType' },
    'insee-wfs-describe-feature-type.xml'
  )
  stubWfs({ REQUEST: 'GetFeature' }, 'insee-wfs-table-data.json')
  stubWfs({ RESULTTYPE: 'hits' }, 'insee-wfs-table-hits.xml')
  stubWfs({ OUTPUTFORMAT: 'csv' }, 'insee-rectangles_200m_menage_erbm.csv')
  stubWfs({ SORTBY: 'idk DESC' }, 'insee-wfs-table-data-sort-idk-d.json')
  // note: the real WFS answers with an error to this request, as the table has no primary key
  stubWfs({ STARTINDEX: '10' }, 'insee-wfs-table-data-page2.json')
}
