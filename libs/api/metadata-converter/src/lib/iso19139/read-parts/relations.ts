import {
  AssociatedRecord,
  SourceRecord,
  RecordTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  filterArray,
  map,
  mapArray,
  pipe,
} from '../../function-utils'
import {
  type MaybeElement,
  findChildElement,
  findChildrenElement,
  findNestedElement,
  readAttribute,
  XmlElement,
} from '../../xml-utils'
import { getAssociationTypeFromCode } from '../utils/association-type.mapper'
import {
  extractLocalizedCharacterString,
  extractCharacterString,
} from './elements'
import { findIdentification } from './identification'

export function readLineage(
  rootEl: XmlElement,
  translations: RecordTranslations
): string | null {
  return pipe(
    findNestedElement(
      'gmd:dataQualityInfo',
      'gmd:DQ_DataQuality',
      'gmd:lineage',
      'gmd:LI_Lineage',
      'gmd:statement'
    ),
    extractLocalizedCharacterString('lineage', translations),
    map(([lineage]) => lineage)
  )(rootEl)
}

export function extractSourceRecords(
  liLineageEl: MaybeElement
): SourceRecord[] {
  if (!liLineageEl) return []
  return pipe(
    findChildrenElement('gmd:source', false),
    mapArray((el) => {
      const uuid = readAttribute('uuidref')(el)
      const title = readAttribute('xlink:title')(el)
      const href = readAttribute('xlink:href')(el)
      if (!uuid && !title && !href) return null
      return {
        ...(uuid ? { uuid } : {}),
        ...(title ? { title } : {}),
        ...(href ? { href } : {}),
      } as SourceRecord
    }),
    filterArray((s): s is SourceRecord => s !== null)
  )(liLineageEl)
}

export function readSourceRecords(rootEl: XmlElement): SourceRecord[] {
  return extractSourceRecords(
    pipe(
      findNestedElement(
        'gmd:dataQualityInfo',
        'gmd:DQ_DataQuality',
        'gmd:lineage',
        'gmd:LI_Lineage'
      )
    )(rootEl)
  )
}

export function extractAssociatedRecords(
  containerName: string,
  aggregateName: string,
  readIdentifier: ChainableFunction<MaybeElement, string | null>
): ChainableFunction<MaybeElement, AssociatedRecord[]> {
  return pipe(
    findChildrenElement(containerName, false),
    mapArray((el) => {
      const aggregateEl = findChildElement(aggregateName, false)(el)
      const uniqueIdentifier = readIdentifier(aggregateEl)
      const associationTypeCode = pipe(
        findNestedElement('gmd:associationType', 'gmd:DS_AssociationTypeCode'),
        readAttribute('codeListValue')
      )(aggregateEl)
      if (!uniqueIdentifier || !associationTypeCode) return null
      return {
        uniqueIdentifier,
        associationType: getAssociationTypeFromCode(associationTypeCode),
      }
    }),
    filterArray((r): r is AssociatedRecord => r !== null)
  )
}

export function readAssociatedRecords(rootEl: XmlElement): AssociatedRecord[] {
  return pipe(
    findIdentification(),
    extractAssociatedRecords(
      'gmd:aggregationInfo',
      'gmd:MD_AggregateInformation',
      pipe(
        findNestedElement(
          'gmd:aggregateDataSetIdentifier',
          'gmd:MD_Identifier',
          'gmd:code'
        ),
        extractCharacterString()
      )
    )
  )(rootEl)
}
