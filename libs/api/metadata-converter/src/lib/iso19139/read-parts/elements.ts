import {
  FieldTranslation,
  ModelTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  combine,
  fallback,
  map,
  pipe,
} from '../../function-utils'
import {
  findChildElement,
  findNestedElements,
  readAttribute,
  readText,
  XmlElement,
} from '../../xml-utils'

export function extractCharacterString(): ChainableFunction<
  XmlElement,
  string
> {
  return pipe(
    fallback(
      findChildElement('gco:CharacterString', false),
      findChildElement('gmx:Anchor', false),
      findChildElement('gmx:MimeFileType', false),
      findChildElement('gco:LocalName', false)
    ),
    readText()
  )
}

/**
 * Translated values will also be collected in the translations object
 */
export function extractLocalizedCharacterString<T extends ModelTranslations>(
  fieldName: string,
  translations?: T
): ChainableFunction<XmlElement, [string, T]> {
  return combine(
    pipe(
      fallback(
        findChildElement('gco:CharacterString', false),
        findChildElement('gmx:Anchor', false)
      ),
      readText()
    ),
    (el) => {
      const translatedValues = findNestedElements(
        'gmd:PT_FreeText',
        'gmd:textGroup',
        'gmd:LocalisedCharacterString'
      )(el)
      const translationsSafe = translations ?? ({} as T)
      if (!translatedValues.length) return translationsSafe
      const valueTranslations: FieldTranslation = translatedValues.reduce(
        (prev, translationEl) => {
          const lang = readAttribute('locale')(translationEl)
            .toLowerCase()
            .replace(/^#/, '')
          const value = readText()(translationEl)
          if (!lang) {
            return prev
          }
          return { ...prev, [lang]: value }
        },
        {}
      )
      translationsSafe[fieldName] = {
        ...translationsSafe[fieldName],
        ...valueTranslations,
      }
      return translationsSafe
    }
  )
}

export function extractDateTime(): ChainableFunction<XmlElement, Date> {
  return pipe(
    fallback(
      findChildElement('gco:DateTime', false),
      findChildElement('gco:Date', false)
    ),
    readText(),
    map((dateStr) => (dateStr ? new Date(dateStr) : null))
  )
}

export function extractDecimal(): ChainableFunction<XmlElement, number> {
  return pipe(
    findChildElement('gco:Decimal', false),
    readText(),
    map((numberStr) => (numberStr ? Number(numberStr) : null))
  )
}

export function extractUrl(): ChainableFunction<XmlElement, URL> {
  const getUrl = pipe(findChildElement('gmd:URL', false), readText())
  const getCharacterString = pipe(
    findChildElement('gco:CharacterString', false),
    readText()
  )
  const getAnchor = pipe(
    findChildElement('gmx:Anchor', false),
    readAttribute('xlink:href')
  )
  return pipe(
    fallback(getUrl, getAnchor, getCharacterString),
    map((urlStr) => {
      try {
        return new URL(urlStr)
      } catch (e) {
        return null
      }
    })
  )
}

export function extractMandatoryUrl() {
  return fallback(extractUrl(), () => new URL('http://missing'))
}
