import {
  DatasetOnlineResource,
  OnlineLinkResource,
  OnlineResource,
  OnlineResourceTranslations,
  ServiceOnlineResource,
} from '@geonetwork-ui/common/domain/model/record'
import { matchMimeType, matchProtocol } from '../../common/distribution.mapper'
import {
  ChainableFunction,
  combine,
  flattenArray,
  map,
  mapArray,
  pipe,
} from '../../function-utils'
import {
  type MaybeElement,
  findChildElement,
  findNestedElement,
  findNestedElements,
  findParent,
  readAttribute,
  XmlElement,
} from '../../xml-utils'
import {
  extractCharacterString,
  extractMandatoryUrl,
  extractLocalizedCharacterString,
} from './elements'
import { readKind } from './identification'

const getMimeType = pipe(
  findParent('gmd:MD_Distribution'),
  findNestedElement('gmd:distributionFormat', 'gmd:MD_Format', 'gmd:name'),
  extractCharacterString(),
  map(matchMimeType)
)

/**
 * Extract online resources from an MD_Distribution element
 * @param getMimeTypeFn This function starts from a gmd:transferOptions element
 */
export function extractDatasetOnlineResources(
  getMimeTypeFn: ChainableFunction<MaybeElement, string | null>
): ChainableFunction<MaybeElement, DatasetOnlineResource[]> {
  const getUrl = pipe(findChildElement('gmd:linkage'), extractMandatoryUrl())
  const getProtocolStr = pipe(
    findChildElement('gmd:protocol'),
    extractCharacterString()
  )
  const getProtocol = pipe(getProtocolStr, map(matchProtocol))
  const getOnlineFunction = pipe(
    findNestedElement('gmd:function', 'gmd:CI_OnLineFunctionCode'),
    readAttribute('codeListValue')
  )
  const getIsService = pipe(
    getProtocol,
    map((protocol) => protocol !== 'other')
  )
  const getIsDownload = pipe(
    combine(getIsService, getOnlineFunction, getProtocolStr),
    map(
      ([isService, onlineFunction, protocolStr]) =>
        (!isService && onlineFunction === 'download') ||
        /download/i.test(protocolStr as string)
    )
  )
  const getName = pipe(
    findChildElement('gmd:name'),
    extractLocalizedCharacterString<OnlineResourceTranslations>('name')
  )
  const getDescription = pipe(
    findChildElement('gmd:description'),
    extractLocalizedCharacterString<OnlineResourceTranslations>('description')
  )
  return pipe(
    findNestedElements(
      'gmd:transferOptions',
      'gmd:MD_DigitalTransferOptions',
      'gmd:onLine',
      'gmd:CI_OnlineResource'
    ),
    mapArray(
      combine(
        getIsService,
        getIsDownload,
        getProtocol,
        getUrl,
        getName,
        getDescription,
        getMimeTypeFn
      )
    ),
    mapArray(
      ([
        isService,
        isDownload,
        protocol,
        url,
        [name, nameTranslations],
        [description, descriptionTranslations],
        mimeType,
      ]) => {
        const translations = {
          ...nameTranslations,
          ...descriptionTranslations,
        }
        if (isService) {
          return {
            type: 'service',
            url: url,
            accessServiceProtocol: protocol,
            ...(name && { identifierInService: name }), // should we keep the identifierInService? read-write duplicate with name
            ...(name && { name }),
            ...(description && { description }),
            translations,
          }
        } else if (isDownload) {
          return {
            type: 'download',
            url: url,
            ...(name && { name }),
            ...(description && { description }),
            ...(mimeType && { mimeType }),
            translations,
          }
        } else {
          return {
            type: 'link',
            url: url,
            ...(name && { name }),
            ...(description && { description }),
            translations,
          }
        }
      }
    )
  )
}

export function extractServiceOnlineResources(): ChainableFunction<
  MaybeElement,
  ServiceOnlineResource[]
> {
  const getUrl = pipe(findChildElement('gmd:linkage'), extractMandatoryUrl())
  const getProtocolStr = pipe(
    findChildElement('gmd:protocol'),
    extractCharacterString()
  )
  const getProtocol = pipe(getProtocolStr, map(matchProtocol))
  const getOnlineFunction = pipe(
    findNestedElement('gmd:function', 'gmd:CI_OnLineFunctionCode'),
    readAttribute('codeListValue')
  )
  const getIsLink = pipe(
    getOnlineFunction,
    map((onlineFunction) => onlineFunction === 'information')
  )
  const getName = pipe(
    findChildElement('gmd:name'),
    extractLocalizedCharacterString<OnlineResourceTranslations>('name')
  )
  const getDescription = pipe(
    findChildElement('gmd:description'),
    extractLocalizedCharacterString<OnlineResourceTranslations>(
      'description',
      {}
    )
  )
  return pipe(
    findNestedElements(
      'gmd:transferOptions',
      'gmd:MD_DigitalTransferOptions',
      'gmd:onLine',
      'gmd:CI_OnlineResource'
    ),
    mapArray(combine(getIsLink, getProtocol, getUrl, getName, getDescription)),
    mapArray(
      ([
        isLink,
        protocol,
        url,
        [name, nameTranslations],
        [description, descriptionTranslations],
      ]) => {
        const translations = {
          ...nameTranslations,
          ...descriptionTranslations,
        }
        if (isLink) {
          return {
            type: 'link',
            url: url,
            ...(name && { name }),
            ...(description && { description }),
            translations,
          }
        } else {
          return {
            type: 'endpoint',
            url: url,
            accessServiceProtocol: protocol,
            ...(description && { description }),
            translations,
          }
        }
      }
    )
  )
}

export function extractReuseOnlineResources(): ChainableFunction<
  MaybeElement,
  OnlineLinkResource[]
> {
  const getUrl = pipe(findChildElement('gmd:linkage'), extractMandatoryUrl())
  const getName = pipe(
    findChildElement('gmd:name'),
    extractLocalizedCharacterString<OnlineResourceTranslations>('name')
  )
  const getDescription = pipe(
    findChildElement('gmd:description'),
    extractLocalizedCharacterString<OnlineResourceTranslations>(
      'description',
      {}
    )
  )
  return pipe(
    findNestedElements(
      'gmd:transferOptions',
      'gmd:MD_DigitalTransferOptions',
      'gmd:onLine',
      'gmd:CI_OnlineResource'
    ),
    mapArray(combine(getUrl, getName, getDescription)),
    mapArray(
      ([
        url,
        [name, nameTranslations],
        [description, descriptionTranslations],
      ]) => {
        const translations = {
          ...nameTranslations,
          ...descriptionTranslations,
        }
        return {
          type: 'link',
          url: url,
          ...(name && { name }),
          ...(description && { description }),
          translations,
        }
      }
    )
  )
}

export function readOnlineResources(rootEl: XmlElement): OnlineResource[] {
  let getOnlineResources: ChainableFunction<MaybeElement, OnlineResource[]>
  if (readKind(rootEl) === 'dataset') {
    getOnlineResources = (el) => extractDatasetOnlineResources(getMimeType)(el)
  } else if (readKind(rootEl) === 'service') {
    getOnlineResources = extractServiceOnlineResources()
  } else {
    getOnlineResources = extractReuseOnlineResources()
  }
  return pipe(
    findNestedElements('gmd:distributionInfo', 'gmd:MD_Distribution'),
    mapArray(getOnlineResources),
    flattenArray()
  )(rootEl)
}
