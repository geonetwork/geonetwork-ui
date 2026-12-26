import {
  Constraint,
  ConstraintTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  combine,
  filterArray,
  flattenArray,
  map,
  mapArray,
  pipe,
} from '../../function-utils'
import {
  type MaybeElement,
  findChildrenElement,
  findNestedElements,
  readAttribute,
  XmlElement,
} from '../../xml-utils'
import { extractLocalizedCharacterString, extractUrl } from './elements'
import { findIdentification } from './identification'

// from gmd:resourceConstraints
export function extractLegalConstraints(): ChainableFunction<
  MaybeElement,
  Array<Constraint>
> {
  return pipe(
    findChildrenElement('gmd:MD_LegalConstraints', false),
    filterArray(
      pipe(
        findChildrenElement('gmd:MD_RestrictionCode'),
        mapArray(readAttribute('codeListValue')),
        map((values) => values.indexOf('license') === -1)
      )
    ),
    mapArray(
      combine(
        findChildrenElement('gmd:otherConstraints'),
        findChildrenElement('gmd:useLimitation')
      )
    ),
    flattenArray(),
    flattenArray(),
    mapArray(
      combine(
        extractLocalizedCharacterString<ConstraintTranslations>('text'),
        extractUrl()
      )
    ),
    mapArray(([[text, translations], url]) => ({
      ...(url && { url }),
      text: text as string,
      translations,
    }))
  )
}

// from gmd:resourceConstraints
export function extractSecurityConstraints(): ChainableFunction<
  MaybeElement,
  Array<Constraint>
> {
  return pipe(
    findNestedElements('gmd:MD_SecurityConstraints', 'gmd:useLimitation'),
    flattenArray(),
    mapArray(
      combine(
        extractLocalizedCharacterString<ConstraintTranslations>('text'),
        extractUrl()
      )
    ),
    mapArray(([[text, translations], url]) => ({
      ...(url && { url }),
      text: text as string,
      translations,
    }))
  )
}

// from gmd:resourceConstraints
export function extractOtherConstraints(): ChainableFunction<
  MaybeElement,
  Array<Constraint>
> {
  return pipe(
    findNestedElements('gmd:MD_Constraints', 'gmd:useLimitation'),
    flattenArray(),
    mapArray(
      combine(
        extractLocalizedCharacterString<ConstraintTranslations>('text'),
        extractUrl()
      )
    ),
    mapArray(([[text, translations], url]) => ({
      ...(url && { url }),
      text: text as string,
      translations,
    }))
  )
}

// from gmd:resourceConstraints
export function extractLicenses(): ChainableFunction<
  MaybeElement,
  Array<Constraint>
> {
  return pipe(
    findChildrenElement('gmd:MD_LegalConstraints', false),
    filterArray(
      pipe(
        findChildrenElement('gmd:MD_RestrictionCode'),
        mapArray(readAttribute('codeListValue')),
        map((values) => values.indexOf('license') > -1)
      )
    ),
    mapArray(
      combine(
        findChildrenElement('gmd:otherConstraints'),
        findChildrenElement('gmd:useLimitation')
      )
    ),
    flattenArray(),
    flattenArray(),
    mapArray(
      combine(
        extractLocalizedCharacterString<ConstraintTranslations>('text'),
        extractUrl()
      )
    ),
    mapArray(([[text, translations], url]) => ({
      ...(url && { url }),
      text: text as string,
      translations,
    }))
  )
}

const getConstraints = pipe(
  findIdentification(),
  findChildrenElement('gmd:resourceConstraints', false)
)

export function readLegalConstraints(rootEl: XmlElement): Constraint[] {
  return pipe(
    getConstraints,
    mapArray(extractLegalConstraints()),
    flattenArray(),
    flattenArray()
  )(rootEl)
}

export function readSecurityConstraints(rootEl: XmlElement): Constraint[] {
  return pipe(
    getConstraints,
    mapArray(extractSecurityConstraints()),
    flattenArray()
  )(rootEl)
}

export function readOtherConstraints(rootEl: XmlElement): Constraint[] {
  return pipe(
    getConstraints,
    mapArray(extractOtherConstraints()),
    flattenArray()
  )(rootEl)
}

export function readLicenses(rootEl: XmlElement): Constraint[] {
  return pipe(
    getConstraints,
    mapArray(extractLicenses()),
    flattenArray()
  )(rootEl)
}
