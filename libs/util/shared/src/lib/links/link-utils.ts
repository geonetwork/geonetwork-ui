import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import {
  DatasetOnlineResource,
  ServiceOnlineResource,
  ServiceProtocol,
} from '@geonetwork-ui/common/domain/model/record'
import {
  OgcApiEndpoint,
  WfsEndpoint,
  WmsEndpoint,
  type WmsLayerFull,
  WmtsEndpoint,
} from '@camptocamp/ogc-client'
import chroma from 'chroma-js'

marker('downloads.wfs.featuretype.not.found')

export const FORMATS = {
  csv: {
    extensions: ['csv'],
    priority: 1,
    color: '#F6A924',
    mimeTypes: ['text/csv', 'application/csv'],
  },
  excel: {
    extensions: [
      'excel2007',
      'xlsx',
      'openxmlformats-officedocument',
      'excel',
      'xls',
      'ms-excel',
    ],
    priority: 2,
    color: '#FFDE10',
    mimeTypes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/msexcel',
    ],
  },
  geojson: {
    extensions: ['geojson'],
    priority: 3,
    color: '#293C6F',
    mimeTypes: ['application/geo+json', 'application/vnd.geo+json'],
  },
  json: {
    extensions: ['json'],
    priority: 3,
    color: '#84D0F0',
    mimeTypes: ['application/json'],
  },
  shp: {
    extensions: ['shp', 'shape', 'zipped-shapefile'],
    priority: 4,
    color: '#009036',
    mimeTypes: ['x-gis/x-shapefile'],
  },
  gml: {
    extensions: ['gml'],
    priority: 5,
    color: '#E75113',
    mimeTypes: [
      'application/gml+xml',
      'application/vnd.ogc.gml',
      'text/xml; subtype=gml',
      'text/xml; subtype=gml/2.1.2',
      'text/xml; subtype=gml/3.1.1',
      'text/xml; subtype=gml/3.2.1',
    ],
  },
  kml: {
    extensions: ['kml', 'kmz'],
    priority: 6,
    color: '#F4B5D0',
    mimeTypes: [
      'application/vnd.google-earth.kml+xml',
      'application/vnd.google-earth.kmz',
    ],
  },
  gpkg: {
    extensions: ['gpkg', 'geopackage'],
    priority: 7,
    color: '#7D5D9F',
    mimeTypes: ['application/geopackage+sqlite3'],
  },
  zip: {
    extensions: ['zip', 'tar.gz', 'gz', '7z', '7zip'],
    priority: 8,
    color: '#B0CB52',
    mimeTypes: [
      'application/zip',
      'application/x-zip',
      'application/x-compressed',
      'application/x-7z-compressed',
      'application/gzip',
      'application/x-gzip',
    ],
  },
  pdf: {
    extensions: ['pdf'],
    priority: 9,
    color: '#49579E',
    mimeTypes: ['application/pdf'],
  },
  jpg: {
    extensions: ['jpg', 'jpeg', 'jfif', 'pjpeg', 'pjp'],
    priority: 9,
    color: '#C4A98F',
    mimeTypes: ['image/jpeg'],
  },
  png: {
    extensions: ['png'],
    priority: 10,
    color: '#8B5A3C',
    mimeTypes: ['image/png'],
  },
  tiff: {
    extensions: ['tiff', 'tif', 'geotiff', 'geotif'],
    priority: 11,
    color: '#6B4423',
    mimeTypes: ['image/tiff'],
  },
  svg: {
    extensions: ['svg'],
    priority: 12,
    color: '#EB6D82',
    mimeTypes: ['image/svg+xml'],
  },
  dxf: {
    extensions: ['dxf'],
    priority: 13,
    color: '#DCCD00',
    mimeTypes: ['application/x-dxf', 'image/x-dxf'],
  },
  html: {
    extensions: ['html', 'htm'],
    priority: 14,
    color: '#C0C9B6',
    mimeTypes: ['text/html'],
  },
  xml: {
    extensions: ['xml'],
    priority: 15,
    color: '#9B59B6',
    mimeTypes: ['application/xml', 'text/xml'],
  },
  fgb: {
    extensions: ['fgb', 'flatgeobuf'],
    priority: 16,
    color: '#A8111C',
    mimeTypes: ['application/flatgeobuf'],
  },
  jsonfg: {
    extensions: ['jsonfg', 'jsonfgc'],
    priority: 17,
    color: '#009EE0',
    mimeTypes: [
      'application/vnd.ogc.fg+json',
      'application/vnd.ogc.fg+json;compatibility=geojson',
    ],
  },
  webp: {
    extensions: ['webp'],
    priority: 18,
    color: '#5A9E6F',
    mimeTypes: ['image/webp'],
  },
  postgis: {
    extensions: ['postgis'],
    priority: 19,
    color: '#336791',
    mimeTypes: [],
  },
} as const

marker('downloads.format.csv')
marker('downloads.format.excel')
marker('downloads.format.geojson')
marker('downloads.format.json')
marker('downloads.format.shp')
marker('downloads.format.gml')
marker('downloads.format.kml')
marker('downloads.format.gpkg')
marker('downloads.format.zip')
marker('downloads.format.pdf')
marker('downloads.format.jpg')
marker('downloads.format.png')
marker('downloads.format.tiff')
marker('downloads.format.svg')
marker('downloads.format.dxf')
marker('downloads.format.html')
marker('downloads.format.xml')
marker('downloads.format.fgb')
marker('downloads.format.jsonfg')
marker('downloads.format.webp')
marker('downloads.format.postgis')

export type FileFormat = keyof typeof FORMATS

const FORMAT_NAMES = Object.keys(FORMATS) as FileFormat[]

export function getFormatPriority(linkFormat: FileFormat): number {
  for (const format of FORMAT_NAMES) {
    for (const ext of FORMATS[format].extensions) {
      if (new RegExp(`${ext}`, 'i').test(linkFormat)) {
        const priority: number = FORMATS[format].priority
        return priority === 0 ? 0 : FORMAT_NAMES.length - priority
      }
    }
  }
  return 0
}

export function getMimeTypePriority(
  link: DatasetOnlineResource | ServiceOnlineResource
): number {
  const format = getFileFormat(link)
  if (!format || !FORMATS[format]) return -1

  if ('mimeType' in link && link.mimeType) {
    const mimeTypes: readonly string[] = FORMATS[format].mimeTypes
    const index = mimeTypes.indexOf(link.mimeType)
    return index !== -1 ? index : FORMATS[format].mimeTypes.length
  }
  return 0
}

export function getLinkPriority(
  link: DatasetOnlineResource | ServiceOnlineResource
): number {
  return getFormatPriority(getFileFormat(link) as FileFormat)
}

export function isMimeTypeKnown(mimeType: string): boolean {
  for (const format of FORMAT_NAMES) {
    for (const mt of FORMATS[format].mimeTypes) {
      if (mimeType === mt) return true
    }
  }
  return false
}

export function getFileFormatFromServiceOutput(
  serviceOutput: string
): FileFormat | null {
  function formatMatcher(format: (typeof FORMATS)[FileFormat]): boolean {
    const output = serviceOutput.toLowerCase()
    return (
      format.extensions.some((extension: string) =>
        output.includes(extension)
      ) ||
      format.mimeTypes.some((mimeType: string) => output.includes(mimeType))
    )
  }
  for (const formatName of FORMAT_NAMES) {
    if (formatMatcher(FORMATS[formatName])) {
      return formatName
    }
  }
  return null
}

export function getFileFormat(
  link: DatasetOnlineResource | ServiceOnlineResource
): FileFormat | null {
  if ('accessServiceProtocol' in link) {
    if ((link.accessServiceProtocol as string) in FORMATS) {
      return link.accessServiceProtocol as FileFormat
    }
  }
  if ('mimeType' in link) {
    const mimeTypeFormat = mimeTypeToFormat(link.mimeType)
    if (mimeTypeFormat !== null) {
      return mimeTypeFormat
    }
  }
  for (const format of FORMAT_NAMES) {
    for (const alias of FORMATS[format].extensions) {
      if (checkFileFormat(link, alias as FileFormat)) return format
      if (isFormatInQueryParam(link, alias)) return format
    }
  }
  return null
}

export function isFormatInQueryParam(
  link: DatasetOnlineResource | ServiceOnlineResource,
  alias: string
): boolean {
  const queryParams = link.url.searchParams
  if (!queryParams) return false
  for (const [key, value] of queryParams.entries()) {
    if (key === 'format' || key === 'f') {
      return value === alias
    }
  }
  return false
}

export function mimeTypeToFormat(
  mimeType: string | undefined
): FileFormat | null {
  for (const format of FORMAT_NAMES) {
    for (const mt of FORMATS[format].mimeTypes) {
      if (mimeType === mt) return format
    }
  }
  return null
}

export function checkFileFormat(
  link: DatasetOnlineResource | ServiceOnlineResource,
  format: FileFormat
): boolean {
  return (
    ('name' in link &&
      new RegExp(`[./]${format}`, 'i').test(
        (link.name as string).toLowerCase()
      )) ||
    ('url' in link &&
      new RegExp(`[./]${format}`, 'i').test(link.url.toString())) ||
    ('name' in link &&
      new RegExp(`\\b${format}\\b`, 'i').test(link.name as string))
  )
}

export function getBadgeColor(linkFormat: FileFormat | null): string {
  for (const format of FORMAT_NAMES) {
    for (const alias of FORMATS[format].extensions) {
      if (new RegExp(`${alias}`, 'i').test(linkFormat as string))
        return FORMATS[format].color
    }
  }
  return 'var(--color-gray-950)'
}

/**
 * Text color to use on a badge of the given format: black or white, whichever
 * contrasts more with the badge color (always at least 4.5:1)
 */
export function getBadgeTextColor(linkFormat: FileFormat | null): string {
  const background = getBadgeColor(linkFormat)
  if (!chroma.valid(background)) return 'white'
  return chroma.contrast(background, 'white') >=
    chroma.contrast(background, 'black')
    ? 'white'
    : 'black'
}

export function getLinkId(link: DatasetOnlineResource): string {
  const href = link.url.href ?? link.url
  return `${getLinkLabel(link)
    .replace(/Ã©/g, 'e')
    .replace(/Ã¨/g, 'e')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')}-${href}`
}

export function getLinkLabel(
  link: DatasetOnlineResource | ServiceOnlineResource
): string {
  let format: string | null = ''
  switch (link.type) {
    case 'service':
      {
        switch (link.accessServiceProtocol) {
          case 'wfs':
            format = 'WFS'
            break
          case 'wms':
            format = 'WMS'
            break
          case 'wmts':
            format = 'WMTS'
            break
          case 'tms':
            format = 'TMS'
            break
          case 'esriRest':
            format = 'REST'
            break
        }
      }
      break
    default:
      format = getFileFormat(link)
  }
  const label = (link.description ||
    ('name' in link ? link.name : '')) as string
  return format ? `${label} (${format})` : label
}

export async function getLayers(
  url: string,
  serviceProtocol: ServiceProtocol,
  deep = false
) {
  switch (serviceProtocol) {
    case 'ogcFeatures': {
      const layers = await new OgcApiEndpoint(url).allCollections
      return layers
    }
    case 'wfs': {
      const endpointWfs = await new WfsEndpoint(url).isReady()
      const featureTypes = endpointWfs.getFeatureTypes()
      if (!deep) {
        return featureTypes
      }
      const layers = (
        await Promise.allSettled(
          featureTypes.map((collection) => {
            return endpointWfs.getFeatureTypeFull(collection.name)
          })
        )
      )
        .filter((settled) => settled.status === 'fulfilled')
        .map((fulfilled) => fulfilled.value)
      return layers
    }
    case 'wms': {
      const endpointWms = await new WmsEndpoint(url).isReady()
      const layersSummary = endpointWms
        .getLayers()
        .flatMap((layer) => wmsLayerFlatten(layer as WmsLayerFull))
        .filter((l) => l.name)
      if (!deep) {
        return layersSummary
      }
      const layers = layersSummary.map((collection) =>
        endpointWms.getLayerByName(collection.name as string)
      )
      return layers
    }
    case 'wmts': {
      const endpointWmts = await new WmtsEndpoint(url).isReady()
      return endpointWmts.getLayers()
    }
    default:
      return undefined
  }
}

export function wmsLayerFlatten(
  layerFull: WmsLayerFull
): Pick<WmsLayerFull, 'title' | 'name' | 'abstract'>[] {
  const layer = {
    title: layerFull.title,
    name: layerFull.name,
    abstract: layerFull.abstract,
  }

  return 'children' in layerFull && Array.isArray(layerFull.children)
    ? [layer, ...layerFull.children.flatMap(wmsLayerFlatten)]
    : [layer]
}

export function getMimeTypeForFormat(format: FileFormat | null): string | null {
  return format && format in FORMATS
    ? (FORMATS[format.toLowerCase() as FileFormat].mimeTypes[0] as string)
    : null
}
