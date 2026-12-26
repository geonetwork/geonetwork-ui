import {
  CatalogRecord,
  Keyword,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { ThesaurusModel } from '@geonetwork-ui/common/domain/model/thesaurus'
import { map, noop, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedElement,
  findNestedElements,
  removeChildren,
  removeChildrenByName,
  setTextContent,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import {
  writeCharacterString,
  writeAnchor,
  writeLocalizedCharacterString,
} from './elements'
import { findOrCreateIdentification } from './identification'

export function removeKeywords() {
  return removeChildren(pipe(findNestedElements('gmd:descriptiveKeywords')))
}

// returns a <gmd:thesaurusName> element
export function createThesaurus(thesaurus: ThesaurusModel) {
  return pipe(
    createNestedElement('gmd:thesaurusName', 'gmd:CI_Citation'),
    appendChildren(
      pipe(
        createElement('gmd:title'),
        writeCharacterString((thesaurus.name || thesaurus.id) as string)
      ),
      pipe(
        createNestedElement('gmd:identifier', 'gmd:MD_Identifier'),
        appendChildren(
          pipe(
            createElement('gmd:code'),
            thesaurus.url
              ? writeAnchor(thesaurus.url, thesaurus.id)
              : writeCharacterString(thesaurus.id as string)
          )
        )
      )
    )
  )
}

export function appendKeywords(
  keywords: Keyword[],
  defaultLanguage: LanguageCode | null
) {
  // keywords are grouped by thesaurus if they have one, otherwise by type
  const keywordsByThesaurus = keywords.reduce<Keyword[][]>((acc, keyword) => {
    const thesaurusId = keyword.thesaurus?.id
    const type = keyword.type
    let existingGroup = acc.find((group) =>
      thesaurusId
        ? group[0].thesaurus?.id === thesaurusId
        : group[0].type === type && !group[0].thesaurus
    )
    if (!existingGroup) {
      existingGroup = []
      acc.push(existingGroup)
    }
    existingGroup.push(keyword)
    return acc
  }, [])
  return appendChildren(
    ...keywordsByThesaurus.map((keywords) =>
      pipe(
        createNestedElement('gmd:descriptiveKeywords', 'gmd:MD_Keywords'),
        appendChildren(
          pipe(
            createNestedElement('gmd:type', 'gmd:MD_KeywordTypeCode'),
            writeAttribute(
              'codeList',
              'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#MD_KeywordTypeCode'
            ),
            writeAttribute('codeListValue', keywords[0].type)
          )
        ),
        keywords[0].thesaurus
          ? appendChildren(createThesaurus(keywords[0].thesaurus))
          : noop,
        appendChildren(
          ...keywords.map((keyword) =>
            pipe(
              createElement('gmd:keyword'),
              writeLocalizedCharacterString(
                keyword.label,
                keyword.translations?.label,
                defaultLanguage
              )
            )
          )
        )
      )
    )
  )
}

export function writeKeywords(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    removeKeywords(),
    appendKeywords(record.keywords, record.defaultLanguage)
  )(rootEl)
}

export function writeTopics(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    findOrCreateIdentification(),
    removeChildrenByName('gmd:topicCategory'),
    appendChildren(
      ...record.topics.map((topic) =>
        pipe(
          createNestedElement('gmd:topicCategory', 'gmd:MD_TopicCategoryCode'),
          setTextContent(topic)
        )
      )
    )
  )(rootEl)
}
