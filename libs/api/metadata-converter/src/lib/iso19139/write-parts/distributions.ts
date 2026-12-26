import {
  CatalogRecord,
  DatasetOnlineResource,
  DatasetRecord,
  LanguageCode,
  RecordTranslations,
  ReuseRecord,
  ServiceOnlineResource,
  ServiceRecord,
} from '@geonetwork-ui/common/domain/model/record'
import { ChainableFunction, map, noop, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedChild,
  createNestedElement,
  findNestedChildOrCreate,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import {
  writeCharacterString,
  writeLinkage,
  writeLocalizedCharacterString,
} from './elements'
import {
  getServiceDistributionProtocol,
  getServiceEndpointProtocol,
} from './codelists'

export function removeOnlineResources() {
  return removeChildrenByName('gmd:distributionInfo')
}

function appendOnlineResourceFormat(mimeType: string) {
  return appendChildren(
    pipe(
      createNestedElement('gmd:distributionFormat', 'gmd:MD_Format'),
      appendChildren(
        pipe(createElement('gmd:name'), writeCharacterString(mimeType)),
        pipe(
          createElement('gmd:version'),
          writeCharacterString('1.0') // hardcoding this as it most likely won't be used but is mandatory
        )
      )
    )
  )
}

export function createDistributionInfo() {
  return createNestedElement('gmd:distributionInfo', 'gmd:MD_Distribution')
}

// apply to MD_Distribution
export function appendOnlineResource(
  onlineResource: DatasetOnlineResource,
  appendFormatFn: (
    mimeType: string
  ) => ChainableFunction<XmlElement, XmlElement>,
  translations: RecordTranslations,
  defaultLanguage: LanguageCode
) {
  let name: string
  let functionCode: string
  let protocol: string
  if (onlineResource.type === 'service') {
    // should we keep the identifierInService? read-write duplicate with name
    name = onlineResource.identifierInService // this is for GeoNetwork to know the layer name
    functionCode = 'download'
    protocol = getServiceDistributionProtocol(onlineResource)
  } else if (onlineResource.type === 'download') {
    name = onlineResource.name
    functionCode = 'download'
    protocol = 'WWW:DOWNLOAD'
  } else {
    name = onlineResource.name
    functionCode = 'information'
    protocol = 'WWW:LINK'
  }
  const appendTransferOptions = appendChildren(
    pipe(
      createNestedElement(
        'gmd:transferOptions',
        'gmd:MD_DigitalTransferOptions',
        'gmd:onLine',
        'gmd:CI_OnlineResource'
      ),
      writeLinkage(onlineResource.url),
      'description' in onlineResource
        ? appendChildren(
            pipe(
              createElement('gmd:description'),
              writeLocalizedCharacterString(
                onlineResource.description,
                onlineResource.translations?.description,
                defaultLanguage
              )
            )
          )
        : noop,
      name !== undefined
        ? appendChildren(
            pipe(
              createElement('gmd:name'),
              writeLocalizedCharacterString(
                name,
                onlineResource.translations?.name,
                defaultLanguage
              )
            )
          )
        : noop,
      appendChildren(
        pipe(createElement('gmd:protocol'), writeCharacterString(protocol)),
        pipe(
          createNestedElement('gmd:function', 'gmd:CI_OnLineFunctionCode'),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#CI_OnLineFunctionCode'
          ),
          writeAttribute('codeListValue', functionCode)
        )
      )
    )
  )
  return pipe(
    'mimeType' in onlineResource
      ? appendFormatFn(onlineResource.mimeType)
      : noop,
    appendTransferOptions
  )
}

export function findOrCreateDistribution() {
  return (rootEl: XmlElement) => {
    return findNestedChildOrCreate(
      'gmd:distributionInfo',
      'gmd:MD_Distribution'
    )(rootEl)
  }
}

export function createOnlineResource(onlineResource: ServiceOnlineResource) {
  let linkageUrl, functionCode, protocol
  if (onlineResource.type === 'endpoint') {
    linkageUrl = onlineResource.url.toString()
    protocol = getServiceEndpointProtocol(onlineResource)
    functionCode = 'download'
  } else {
    linkageUrl = onlineResource.url.toString()
    functionCode = 'information'
    protocol = 'WWW:LINK'
  }
  const appendTransferOptions = appendChildren(
    pipe(
      createElement('gmd:transferOptions'),
      createNestedChild(
        'gmd:MD_DigitalTransferOptions',
        'gmd:onLine',
        'gmd:CI_OnlineResource'
      ),
      writeLinkage(linkageUrl),
      'description' in onlineResource
        ? appendChildren(
            pipe(
              createElement('gmd:description'),
              writeCharacterString(onlineResource.description)
            )
          )
        : noop,
      'name' in onlineResource
        ? appendChildren(
            pipe(
              createElement('gmd:name'),
              writeCharacterString(onlineResource.name)
            )
          )
        : noop,
      appendChildren(
        pipe(createElement('gmd:protocol'), writeCharacterString(protocol)),
        pipe(
          createNestedElement('gmd:function', 'gmd:CI_OnLineFunctionCode'),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#CI_OnLineFunctionCode'
          ),
          writeAttribute('codeListValue', functionCode)
        )
      )
    )
  )
  return pipe(
    createNestedElement('gmd:distributionInfo', 'gmd:MD_Distribution'),
    appendTransferOptions
  )
}

export function appendDatasetOnlineResources(
  record: DatasetRecord | ReuseRecord,
  rootEl: XmlElement
) {
  appendChildren(
    ...record.onlineResources.map((d) =>
      pipe(
        createDistributionInfo(),
        appendOnlineResource(
          d,
          appendOnlineResourceFormat,
          record.translations,
          record.defaultLanguage
        )
      )
    )
  )(rootEl)
}

export function appendServiceOnlineResources(
  record: ServiceRecord,
  rootEl: XmlElement
) {
  appendChildren(...record.onlineResources.map(createOnlineResource))(rootEl)
}

export function writeOnlineResources(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  removeOnlineResources()(rootEl)

  if (record.kind === 'dataset' || record.kind === 'reuse') {
    appendDatasetOnlineResources(record, rootEl)
    return
  }
  appendServiceOnlineResources(record, rootEl)
}
