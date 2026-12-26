import {
  DatasetRecord,
  ReuseRecord,
} from '@geonetwork-ui/common/domain/model/record'
import {
  appendChildren,
  createElement,
  createNestedElement,
  findNestedChildOrCreate,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { map, pipe } from '../../function-utils'
import {
  appendSourceRecords,
  findOrCreateIdentification,
  writeLocalizedCharacterString,
} from '../../iso19139/write-parts'

export function writeLineage(record: DatasetRecord, rootEl: XmlElement) {
  pipe(
    findNestedChildOrCreate(
      'mdb:resourceLineage',
      'mrl:LI_Lineage',
      'mrl:statement'
    ),
    writeLocalizedCharacterString(
      record.lineage as string,
      record.translations?.lineage,
      record.defaultLanguage
    )
  )(rootEl)
}

export function writeSourceRecords(
  record: DatasetRecord | ReuseRecord,
  rootEl: XmlElement
) {
  pipe(
    findNestedChildOrCreate('mdb:resourceLineage', 'mrl:LI_Lineage'),
    appendSourceRecords(record.sourceRecords)
  )(rootEl)
}

export function writeAssociatedRecords(
  record: DatasetRecord | ReuseRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeChildrenByName('mri:associatedResource'),
    appendChildren(
      ...record.associatedRecords
        .filter((assoc) => assoc.uniqueIdentifier && assoc.associationType)
        .map((assoc) =>
          pipe(
            createNestedElement(
              'mri:associatedResource',
              'mri:MD_AssociatedResource'
            ),
            appendChildren(
              pipe(
                createNestedElement(
                  'mri:associationType',
                  'mri:DS_AssociationTypeCode'
                ),
                writeAttribute(
                  'codeList',
                  'http://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#DS_AssociationTypeCode'
                ),
                writeAttribute('codeListValue', assoc.associationType)
              ),
              pipe(
                createElement('mri:metadataReference'),
                writeAttribute('uuidref', assoc.uniqueIdentifier)
              )
            )
          )
        )
    )
  )(rootEl)
}
