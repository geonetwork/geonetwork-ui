import {
  DatasetRecord,
  SourceRecord,
  ReuseRecord,
} from '@geonetwork-ui/common/domain/model/record'
import { ChainableFunction, map, noop, pipe } from '../../function-utils'
import {
  type MaybeElement,
  appendChildren,
  createElement,
  createNestedElement,
  findNestedChildOrCreate,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { writeLocalizedCharacterString, writeCharacterString } from './elements'
import { findOrCreateIdentification } from './identification'

export function writeLineage(record: DatasetRecord, rootEl: XmlElement) {
  pipe(
    findNestedChildOrCreate(
      'gmd:dataQualityInfo',
      'gmd:DQ_DataQuality',
      'gmd:lineage',
      'gmd:LI_Lineage',
      'gmd:statement'
    ),
    writeLocalizedCharacterString(
      record.lineage as string,
      record.translations?.lineage,
      record.defaultLanguage
    )
  )(rootEl)
}

export function appendSourceRecords(
  sources: SourceRecord[]
): ChainableFunction<MaybeElement, MaybeElement> {
  return pipe(
    removeChildrenByName('gmd:source'),
    appendChildren(
      ...sources
        .filter((source) => source.uuid || source.title || source.href)
        .map((source) =>
          pipe(
            createElement('gmd:source'),
            source.uuid ? writeAttribute('uuidref', source.uuid) : noop,
            source.title ? writeAttribute('xlink:title', source.title) : noop,
            source.href ? writeAttribute('xlink:href', source.href) : noop
          )
        )
    )
  )
}

export function writeSourceRecords(
  record: DatasetRecord | ReuseRecord,
  rootEl: XmlElement
) {
  pipe(
    findNestedChildOrCreate(
      'gmd:dataQualityInfo',
      'gmd:DQ_DataQuality',
      'gmd:lineage',
      'gmd:LI_Lineage'
    ),
    appendSourceRecords(record.sourceRecords)
  )(rootEl)
}

export function writeAssociatedRecords(
  record: DatasetRecord | ReuseRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeChildrenByName('gmd:aggregationInfo'),
    appendChildren(
      ...record.associatedRecords
        .filter((assoc) => assoc.uniqueIdentifier && assoc.associationType)
        .map((assoc) =>
          pipe(
            createNestedElement(
              'gmd:aggregationInfo',
              'gmd:MD_AggregateInformation'
            ),
            appendChildren(
              pipe(
                createNestedElement(
                  'gmd:aggregateDataSetIdentifier',
                  'gmd:MD_Identifier',
                  'gmd:code'
                ),
                writeCharacterString(assoc.uniqueIdentifier)
              ),
              pipe(
                createNestedElement(
                  'gmd:associationType',
                  'gmd:DS_AssociationTypeCode'
                ),
                writeAttribute(
                  'codeList',
                  'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#DS_AssociationTypeCode'
                ),
                writeAttribute('codeListValue', assoc.associationType)
              )
            )
          )
        )
    )
  )(rootEl)
}
