import {
  GraphicOverview,
  LanguageCode,
  RecordKind,
  RecordStatus,
  RecordTranslations,
  ReuseType,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  combine,
  filterArray,
  getAtIndex,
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
import { getStatusFromStatusCode } from '../utils/status.mapper'
import { toLang2 } from '@geonetwork-ui/util/i18n/language-codes'
import { getResourceType, getReuseType } from '../../common/resource-types'
import {
  extractCharacterString,
  extractLocalizedCharacterString,
  extractMandatoryUrl,
} from './elements'

export function extractStatus(): ChainableFunction<MaybeElement, RecordStatus> {
  return pipe(
    findChildElement('gmd:MD_ProgressCode'),
    readAttribute('codeListValue'),
    map(getStatusFromStatusCode)
  )
}

/**
 * Looks for srv:SV_ServiceIdentification or gmd:MD_DataIdentification element
 * Will find the first one that exists, not reading the type of the record
 * (this allows using this function in other similar schemas)
 */
export function findIdentification() {
  return pipe(
    findChildElement('gmd:identificationInfo', false),
    combine(
      findChildElement('gmd:MD_DataIdentification', false),
      findChildElement('srv:SV_ServiceIdentification', false)
    ),
    filterArray((el) => el !== null),
    getAtIndex(0)
  )
}

export function readUniqueIdentifier(rootEl: XmlElement): string | null {
  return pipe(
    findChildElement('gmd:fileIdentifier', false),
    extractCharacterString()
  )(rootEl)
}

export function readKind(rootEl: XmlElement): RecordKind {
  return pipe(
    findNestedElement('gmd:hierarchyLevel', 'gmd:MD_ScopeCode'),
    readAttribute('codeListValue'),
    map((scopeCode): RecordKind => getResourceType(scopeCode))
  )(rootEl)
}

export function readReuseType(rootEl: XmlElement): ReuseType | undefined {
  return pipe(
    findNestedElement('gmd:hierarchyLevel', 'gmd:MD_ScopeCode'),
    readAttribute('codeListValue'),
    map(getReuseType)
  )(rootEl)
}

export function readTitle(
  rootEl: XmlElement,
  translations: RecordTranslations
): string | null {
  return pipe(
    findIdentification(),
    findNestedElement('gmd:citation', 'gmd:CI_Citation', 'gmd:title'),
    extractLocalizedCharacterString('title', translations),
    map(([title]) => title)
  )(rootEl)
}

export function readAbstract(
  rootEl: XmlElement,
  translations: RecordTranslations
): string | null {
  return pipe(
    findIdentification(),
    findChildElement('gmd:abstract', false),
    extractLocalizedCharacterString('abstract', translations),
    map(([abstract]) => abstract)
  )(rootEl)
}

export function readStatus(rootEl: XmlElement): RecordStatus {
  return pipe(
    findIdentification(),
    findChildElement('gmd:status', false),
    extractStatus()
  )(rootEl)
}

export function readOverviews(rootEl: XmlElement): GraphicOverview[] {
  return pipe(
    findIdentification(),
    findChildrenElement('gmd:graphicOverview', false),
    mapArray(
      combine(
        pipe(findChildElement('gmd:fileName'), extractMandatoryUrl()),
        pipe(findChildElement('gmd:fileDescription'), extractCharacterString())
      )
    ),
    mapArray(([url, description]) => ({
      url,
      ...(description && { description }),
    }))
  )(rootEl)
}

export function readOtherLanguages(rootEl: XmlElement): LanguageCode[] {
  const defaultLanguage = readDefaultLanguage(rootEl)
  return pipe(
    findChildrenElement('gmd:locale', false),
    mapArray(
      pipe(
        findChildElement('lan:LanguageCode'),
        readAttribute('codeListValue'),
        map((lang) => toLang2(lang?.toLowerCase()) ?? lang)
      )
    ),
    map((languages) =>
      languages.filter((lang): lang is LanguageCode => lang !== null)
    ),
    map((languages) =>
      languages.length ? languages : [defaultLanguage as LanguageCode]
    )
  )(rootEl)
}

export function readDefaultLanguage(rootEl: XmlElement): LanguageCode | null {
  return pipe(
    findChildElement('gmd:language', false),
    findChildElement('lan:LanguageCode'),
    readAttribute('codeListValue'),
    map((lang) => (lang ? toLang2(lang.toLowerCase()) : null))
  )(rootEl)
}

export function readResourceIdentifier(
  rootEl: XmlElement
): Array<{ code: string; codeSpace?: string; url?: string }> {
  const code = pipe(
    findIdentification(),
    findNestedElement(
      'gmd:citation',
      'gmd:CI_Citation',
      'gmd:identifier',
      'gmd:MD_Identifier',
      'gmd:code'
    ),
    extractCharacterString()
  )(rootEl)

  return code ? [{ code }] : []
}
