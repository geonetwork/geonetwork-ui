import {
  DatasetRecord,
  FieldTranslation,
} from '@geonetwork-ui/common/domain/model/record'
import { Geometry } from 'geojson'
import { map, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedElement,
  findNestedChildOrCreate,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { writeGeometry } from '../utils/geometry'
import { findOrCreateIdentification } from './identification'
import { writeDecimal, writeLocalizedCharacterString } from './elements'

export function writeSpatialRepresentation(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  if (!record.spatialRepresentation) {
    pipe(
      findOrCreateIdentification(),
      removeChildrenByName('gmd:spatialRepresentationType')
    )(rootEl)
    return
  }
  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate(
      'gmd:spatialRepresentationType',
      'gmd:MD_SpatialRepresentationTypeCode'
    ),
    writeAttribute(
      'codeList',
      'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_SpatialRepresentationTypeCode'
    ),
    writeAttribute('codeListValue', record.spatialRepresentation)
  )(rootEl)
}

export function writeSpatialExtents(record: DatasetRecord, rootEl: XmlElement) {
  const appendBoundingPolygon = (geometry?: Geometry) => {
    if (!geometry) return null
    return pipe(
      createElement('gmd:EX_BoundingPolygon'),
      appendChildren(
        pipe(
          createElement('gmd:polygon'),
          appendChildren(() => writeGeometry(geometry))
        )
      )
    )
  }

  const appendGeographicBoundingBox = (
    bbox?: [number, number, number, number]
  ) => {
    if (!bbox) return null
    return pipe(
      createElement('gmd:EX_GeographicBoundingBox'),
      appendChildren(
        pipe(createElement('gmd:westBoundLongitude'), writeDecimal(bbox[0])),
        pipe(createElement('gmd:eastBoundLongitude'), writeDecimal(bbox[2])),
        pipe(createElement('gmd:southBoundLatitude'), writeDecimal(bbox[1])),
        pipe(createElement('gmd:northBoundLatitude'), writeDecimal(bbox[3]))
      )
    )
  }

  const appendGeographicDescription = (
    description?: string,
    translations?: FieldTranslation
  ) => {
    if (!description) return null
    return pipe(
      createNestedElement(
        'gmd:EX_GeographicDescription',
        'gmd:geographicIdentifier',
        'gmd:MD_Identifier',
        'gmd:code'
      ),
      writeLocalizedCharacterString(
        description,
        translations,
        record.defaultLanguage
      )
    )
  }

  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:extent', 'gmd:EX_Extent'),
    removeChildrenByName('gmd:geographicElement'),
    appendChildren(
      ...record.spatialExtents.map((extent) =>
        pipe(
          createElement('gmd:geographicElement'),
          appendChildren(
            appendBoundingPolygon(extent.geometry),
            appendGeographicBoundingBox(extent.bbox),
            appendGeographicDescription(
              extent.description,
              extent.translations?.description
            )
          )
        )
      )
    )
  )(rootEl)
}
