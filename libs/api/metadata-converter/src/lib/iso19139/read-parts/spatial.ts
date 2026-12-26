import {
  ModelTranslations,
  SpatialRepresentationType,
} from '@geonetwork-ui/common/domain/model/record'
import { Geometry } from 'geojson'
import { combine, filterArray, map, mapArray, pipe } from '../../function-utils'
import {
  type MaybeElement,
  findChildElement,
  findNestedElement,
  findNestedElements,
  firstChildElement,
  readAttribute,
  XmlElement,
} from '../../xml-utils'
import { readGeometry } from '../utils/geometry'
import { findIdentification } from './identification'
import { extractDecimal, extractLocalizedCharacterString } from './elements'

export function getSpatialRepresentationFromCode(
  spatialRepresentationCode: string | null
): SpatialRepresentationType | null {
  switch (spatialRepresentationCode) {
    case 'grid':
    case 'vector':
    case 'tin':
    case 'table':
    case 'point':
      return spatialRepresentationCode
    default:
      return null
  }
}

export function readSpatialRepresentation(
  rootEl: XmlElement
): SpatialRepresentationType | null {
  return pipe(
    findIdentification(),
    findNestedElement(
      'gmd:spatialRepresentationType',
      'gmd:MD_SpatialRepresentationTypeCode'
    ),
    readAttribute('codeListValue'),
    map(getSpatialRepresentationFromCode)
  )(rootEl)
}

export function readSpatialExtents(rootEl: XmlElement) {
  const extractGeometry = (rootEl: MaybeElement): Geometry | null => {
    if (!rootEl) return null
    return pipe(
      findChildElement('gmd:polygon', false),
      firstChildElement,
      map((el) => (el ? readGeometry(el) : null))
    )(rootEl)
  }

  const extractBBox = (
    rootEl: MaybeElement
  ): [number, number, number, number] | null => {
    if (!rootEl) return null
    return pipe(
      combine(
        pipe(findChildElement('gmd:westBoundLongitude'), extractDecimal()),
        pipe(findChildElement('gmd:southBoundLatitude'), extractDecimal()),
        pipe(findChildElement('gmd:eastBoundLongitude'), extractDecimal()),
        pipe(findChildElement('gmd:northBoundLatitude'), extractDecimal())
      )
    )(rootEl) as [number, number, number, number]
  }

  const extractDescription = (
    rootEl: MaybeElement
  ): [string | null, ModelTranslations] => {
    if (!rootEl) return [null, {}]
    return pipe(
      findNestedElement(
        'gmd:geographicIdentifier',
        'gmd:MD_Identifier',
        'gmd:code'
      ),
      extractLocalizedCharacterString('description')
    )(rootEl)
  }

  return pipe(
    findIdentification(),
    findNestedElements('gmd:extent', 'gmd:EX_Extent', 'gmd:geographicElement'),
    mapArray(
      combine(
        pipe(findChildElement('gmd:EX_BoundingPolygon'), extractGeometry),
        pipe(findChildElement('gmd:EX_GeographicBoundingBox'), extractBBox),
        pipe(
          findChildElement('gmd:EX_GeographicDescription'),
          extractDescription
        )
      )
    ),
    filterArray(
      ([geometry, bbox, [description]]) => !!geometry || !!bbox || !!description
    ),
    mapArray(([geometry, bbox, [description, translations]]) => {
      return {
        ...(geometry && { geometry }),
        ...(bbox && { bbox }),
        ...(description && { description }),
        translations,
      }
    })
  )(rootEl)
}
