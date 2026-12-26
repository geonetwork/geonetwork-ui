import {
  Keyword,
  KeywordTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import { ThesaurusModel } from '@geonetwork-ui/common/domain/model/thesaurus'
import { flattenArray, map, mapArray, pipe } from '../../function-utils'
import {
  type MaybeElement,
  findChildrenElement,
  findNestedElement,
  findNestedElements,
  readAttribute,
  readText,
  XmlElement,
} from '../../xml-utils'
import { getKeywordTypeFromKeywordTypeCode } from '../utils/keyword.mapper'
import {
  extractCharacterString,
  extractUrl,
  extractLocalizedCharacterString,
} from './elements'
import { findIdentification } from './identification'

// from gmd:thesaurusName
export function readThesaurus(rootEl: MaybeElement): ThesaurusModel | null {
  if (!rootEl) return null

  const findIdentifier = findNestedElement(
    'gmd:CI_Citation',
    'gmd:identifier',
    'gmd:MD_Identifier',
    'gmd:code'
  )
  const id = pipe(findIdentifier, extractCharacterString())(rootEl)
  const url = pipe(findIdentifier, extractUrl())(rootEl)
  const name = pipe(
    findNestedElement('gmd:CI_Citation', 'gmd:title'),
    extractCharacterString()
  )(rootEl)
  return {
    id: id as string,
    ...(name && { name }),
    ...(url && { url }),
  }
}

// from gmd:MD_Keywords
export function readKeywordGroup(rootEl: XmlElement): Keyword[] {
  const type = pipe(
    findChildrenElement('gmd:MD_KeywordTypeCode'),
    mapArray(readAttribute('codeListValue')),
    map((values) => getKeywordTypeFromKeywordTypeCode(values[0]))
  )(rootEl)
  const thesaurus = pipe(
    findNestedElement('gmd:thesaurusName'),
    readThesaurus
  )(rootEl)
  return pipe(
    findChildrenElement('gmd:keyword'),
    mapArray((el) => {
      const [label, translations] =
        extractLocalizedCharacterString<KeywordTranslations>('label')(el)
      return {
        ...(thesaurus ? { thesaurus } : {}),
        label,
        type,
        translations,
      } as Keyword
    })
  )(rootEl)
}

export function readKeywords(rootEl: XmlElement): Keyword[] {
  return pipe(
    findIdentification(),
    findNestedElements('gmd:descriptiveKeywords', 'gmd:MD_Keywords'),
    mapArray(readKeywordGroup),
    flattenArray()
  )(rootEl)
}

// not used yet
export function readIsoTopics(rootEl: XmlElement): string[] {
  return pipe(
    findIdentification(),
    findChildrenElement('gmd:MD_TopicCategoryCode', true),
    mapArray((el) => readText()(el) as string)
  )(rootEl)
}
