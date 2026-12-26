import { ServiceProtocol } from '@geonetwork-ui/common/domain/model/record'

export function matchProtocol(
  nullableProtocol: string | null | undefined
): ServiceProtocol {
  const protocol = nullableProtocol as string
  if (/wms/i.test(protocol)) return 'wms'
  if (/wfs/i.test(protocol)) return 'wfs'
  if (/wmts/i.test(protocol)) return 'wmts'
  if (/tms/i.test(protocol)) return 'tms'
  if (/wps/i.test(protocol)) return 'wps'
  if (/ogc\W*api\W*features/i.test(protocol)) return 'ogcFeatures'
  if (/esri/i.test(protocol)) return 'esriRest'
  if (/DOWNLOAD-1/i.test(protocol)) return 'GPFDL'
  if (/DB:POSTGIS/i.test(protocol)) return 'postgis'
  if (/stac\W*items/i.test(protocol)) return 'stac'
  return 'other'
}

export function matchMimeType(format: string | null): string | null {
  if (/shp|shapefile/i.test(format as string)) return 'x-gis/x-shapefile'
  // TODO: check whether the format is a valid mime type
  return format || null
}
