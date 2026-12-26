import {
  FieldTranslation,
  LanguageCode,
} from '@geonetwork-ui/common/domain/model/record'
import { format } from 'date-fns/format'
import { ChainableFunction, map, noop, pipe, tap } from '../../function-utils'
import {
  type MaybeElement,
  appendChildren,
  createChild,
  createNestedElement,
  findChildOrCreate,
  findNestedChildOrCreate,
  removeChildrenByName,
  setTextContent,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'

function writeLocalizedElement(
  writeFn: ChainableFunction<MaybeElement, MaybeElement>,
  text: string,
  translations: FieldTranslation | undefined,
  defaultLanguage: LanguageCode | null
): ChainableFunction<MaybeElement, MaybeElement> {
  if (!translations)
    return pipe(writeFn, removeChildrenByName('gmd:PT_FreeText')) // If no translations, remove existing if any
  function createLocalized(lang: LanguageCode, translation: string) {
    return pipe(
      createNestedElement('gmd:textGroup', 'gmd:LocalisedCharacterString'),
      writeAttribute('locale', `#${lang.toUpperCase()}`),
      setTextContent(translation)
    )
  }
  return pipe(
    writeFn,
    removeChildrenByName('gmd:PT_FreeText'),
    createChild('gmd:PT_FreeText'),
    appendChildren(
      createLocalized(defaultLanguage as LanguageCode, text),
      ...Object.entries(translations).map(([lang, translation]) =>
        createLocalized(lang, translation)
      )
    )
  )
}

export function writeCharacterString(
  text: string
): ChainableFunction<MaybeElement, MaybeElement> {
  return tap(
    pipe(findChildOrCreate('gco:CharacterString'), setTextContent(text))
  )
}

export function writeLocalizedCharacterString(
  text: string,
  translations: FieldTranslation | undefined,
  defaultLanguage: LanguageCode | null
): ChainableFunction<MaybeElement, MaybeElement> {
  return writeLocalizedElement(
    writeCharacterString(text),
    text,
    translations,
    defaultLanguage
  )
}

export function writeLinkage(
  url: URL
): ChainableFunction<MaybeElement, MaybeElement> {
  return tap(
    pipe(
      findNestedChildOrCreate('gmd:linkage', 'gmd:URL'),
      setTextContent(url.toString())
    )
  )
}

export function writeAnchor(
  url: URL,
  text?: string
): ChainableFunction<MaybeElement, MaybeElement> {
  return tap(
    pipe(
      findChildOrCreate('gmx:Anchor'),
      writeAttribute('xlink:href', url.toString()),
      text ? setTextContent(text) : noop
    )
  )
}

export function writeLocalizedAnchor(
  url: URL,
  text: string,
  translations: FieldTranslation | undefined,
  defaultLanguage: LanguageCode | null
): ChainableFunction<MaybeElement, MaybeElement> {
  return writeLocalizedElement(
    writeAnchor(url, text),
    text,
    translations,
    defaultLanguage
  )
}

export function writeDateTime(
  date: Date
): ChainableFunction<MaybeElement, MaybeElement> {
  return pipe(
    findChildOrCreate('gco:DateTime'),
    setTextContent(format(date, "yyyy-MM-dd'T'HH:mm:ss"))
  )
}

export function writeDate(
  date: Date
): ChainableFunction<MaybeElement, MaybeElement> {
  return tap(
    pipe(
      findChildOrCreate('gco:Date'),
      setTextContent(format(date, 'yyyy-MM-dd'))
    )
  )
}

export function writeDecimal(
  decimal: number
): ChainableFunction<MaybeElement, MaybeElement> {
  return tap(
    pipe(findChildOrCreate('gco:Decimal'), setTextContent(decimal.toString()))
  )
}
