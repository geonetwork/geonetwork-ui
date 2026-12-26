import {
  CatalogRecord,
  DatasetRecord,
  LanguageCode,
  RecordStatus,
} from '@geonetwork-ui/common/domain/model/record'
import { map, noop, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedChild,
  createNestedElement,
  findChildOrCreate,
  findNestedChildOrCreate,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { readKind } from '../read-parts'
import { toLang3 } from '@geonetwork-ui/util/i18n/language-codes'
import { kindToCodeListValue } from '../../common/resource-types'
import { writeCharacterString, writeLocalizedCharacterString } from './elements'
import { getProgressCode } from './codelists'

/**
 * Looks for srv:SV_ServiceIdentification or gmd:MD_DataIdentification element
 * depending on record type, create if missing
 */
export function findOrCreateIdentification() {
  return (rootEl: XmlElement) => {
    const kind = readKind(rootEl)
    let eltName = 'gmd:MD_DataIdentification'
    if (kind === 'service') eltName = 'srv:SV_ServiceIdentification'
    return findNestedChildOrCreate('gmd:identificationInfo', eltName)(rootEl)
  }
}

export function writeUniqueIdentifier(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  pipe(
    findChildOrCreate('gmd:fileIdentifier'),
    writeCharacterString(record.uniqueIdentifier)
  )(rootEl)
}

export function writeKind(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findNestedChildOrCreate('gmd:hierarchyLevel', 'gmd:MD_ScopeCode'),
    writeAttribute(
      'codeList',
      'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_ScopeCode'
    ),
    writeAttribute('codeListValue', kindToCodeListValue(record))
  )(rootEl)
}

export function writeTitle(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:citation', 'gmd:CI_Citation', 'gmd:title'),
    writeLocalizedCharacterString(
      record.title,
      record.translations?.title,
      record.defaultLanguage
    )
  )(rootEl)
}

export function writeAbstract(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    findChildOrCreate('gmd:abstract'),
    writeLocalizedCharacterString(
      record.abstract,
      record.translations?.abstract,
      record.defaultLanguage
    )
  )(rootEl)
}

export function writeStatus(record: DatasetRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:status', 'gmd:MD_ProgressCode'),
    writeAttribute(
      'codeList',
      'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_ProgressCode'
    ),
    writeAttribute(
      'codeListValue',
      getProgressCode(record.status as RecordStatus)
    )
  )(rootEl)
}

export function writeReuseType(record: CatalogRecord, rootEl: XmlElement) {
  writeKind(record, rootEl)
}

export function writeGraphicOverviews(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeChildrenByName('gmd:graphicOverview'),
    appendChildren(
      ...record.overviews
        .filter((overview) => overview.url)
        .map((overview) =>
          pipe(
            createNestedElement('gmd:graphicOverview', 'gmd:MD_BrowseGraphic'),
            appendChildren(
              pipe(
                createElement('gmd:fileName'),
                writeCharacterString(overview.url.toString())
              )
            ),
            'description' in overview
              ? appendChildren(
                  pipe(
                    createElement('gmd:fileDescription'),
                    writeCharacterString(overview.description as string)
                  )
                )
              : noop
          )
        )
    )
  )(rootEl)
}

export function writeLanguages(record: DatasetRecord, rootEl: XmlElement) {
  // clear existing
  removeChildrenByName('gmd:locale')(rootEl)

  // do not write down languages if there is nothing else than the default one
  if (!record.otherLanguages?.length) {
    return
  }

  const createLanguageEl = (lang: LanguageCode) =>
    pipe(
      createNestedElement('gmd:locale', 'gmd:PT_Locale'),
      writeAttribute('id', lang.toUpperCase()),
      createNestedChild('gmd:languageCode', 'gmd:LanguageCode'),
      writeAttribute('codeList', 'http://www.loc.gov/standards/iso639-2/'),
      writeAttribute('codeListValue', toLang3(lang) ?? lang)
    )

  // add new languages (only if other than default one)
  appendChildren(
    createLanguageEl(record.defaultLanguage as LanguageCode),
    ...record.otherLanguages.map(createLanguageEl)
  )(rootEl)
}

export function writeDefaultLanguage(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  const lang3 = toLang3(record.defaultLanguage!.toLowerCase())
  return pipe(
    findNestedChildOrCreate('gmd:language', 'gmd:LanguageCode'),
    writeAttribute('codeList', 'http://www.loc.gov/standards/iso639-2/'),
    writeAttribute('codeListValue', lang3)
  )(rootEl)
}

export function writeResourceIdentifier(
  record: DatasetRecord,
  rootEl: XmlElement
) {
  const firstIdentifier = record.resourceIdentifiers?.[0]?.code

  pipe(
    findOrCreateIdentification(),
    findNestedChildOrCreate('gmd:citation', 'gmd:CI_Citation'),
    removeChildrenByName('gmd:identifier'),
    firstIdentifier
      ? pipe(
          createNestedChild('gmd:identifier', 'gmd:MD_Identifier', 'gmd:code'),
          writeCharacterString(firstIdentifier)
        )
      : noop
  )(rootEl)
}
