import { Iso19139Converter } from './iso19139'
import { BaseConverter } from './base.converter'
import { Iso191153Converter } from './iso19115-3'
import { DcatApConverter } from './dcat-ap'
import type { ContentType } from 'rdflib/lib/types'
import type { Individual } from '@geonetwork-ui/common/domain/model/record'
import {
  getRootElement,
  parseXmlString,
  stripNamespace,
  XmlElement,
} from './xml-utils'
import { extractIndividual } from './iso19139/read-parts'
import { extractIndividuals } from './iso19115-3/read-parts'

export type MetadataStandard = 'iso19115-3' | 'iso19139' | 'dcat-ap'

export function findStandardForDocument(
  document: string
): MetadataStandard | null {
  if (document.indexOf('mdb:MD_Metadata') > 0) {
    return 'iso19115-3'
  } else if (document.indexOf('gmd:MD_Metadata') > 0) {
    return 'iso19139'
  } else if (findDcatContentType(document)) {
    return 'dcat-ap'
  }
  return null
}

function findDcatContentType(document: string) {
  if (
    /@prefix\s*[a-z]+\s*:\s*<http:\/\/www\.w3\.org\/ns\/dcat#>\s*\./.test(
      document
    )
  ) {
    return 'text/turtle'
  } else if (/xmlns:[a-z]+="http:\/\/www\.w3\.org\/ns\/dcat#"/.test(document)) {
    return 'application/rdf+xml'
  } else if (
    /"[a-zA-Z]+"\s*:\s*"http:\/\/www\.w3\.org\/ns\/dcat#/.test(document)
  ) {
    return 'application/ld+json'
  }
  return null
}

export function findConverterForStandard(
  standard: MetadataStandard,
  dcatContentType?: ContentType
): BaseConverter<string> {
  switch (standard) {
    case 'iso19115-3':
      return new Iso191153Converter()
    case 'iso19139':
      return new Iso19139Converter()
    case 'dcat-ap':
      return new DcatApConverter(dcatContentType)
    default:
      throw new Error(`No converter found for the standard: ${standard}`)
  }
}

export function findConverterForDocument(
  document: string
): BaseConverter<string> {
  const standard = findStandardForDocument(document)
  if (!standard) {
    throw new Error(`No suitable converter found for the following document:
${document.substring(0, 400)}...`)
  }
  return findConverterForStandard(standard, findDcatContentType(document))
}

const CONTACT_FRAGMENT_READERS: Record<string, (el: XmlElement) => Individual> =
  {
    'gmd:CI_ResponsibleParty': extractIndividual(),
    'cit:CI_Responsibility': (el) => {
      // Standalone individuals take precedence over organisation members:
      // fragments holding several individuals are not supported yet.
      const individual = extractIndividuals()(el)[0]
      if (!individual) {
        throw new Error('Contact fragment holds no party')
      }
      return individual
    },
  }

export const CONTACT_FRAGMENT_ROOTS: readonly string[] = Object.keys(
  CONTACT_FRAGMENT_READERS
)

export function readContactFragment(fragment: string): Individual {
  const rootEl = getRootElement(parseXmlString(fragment))
  const root = CONTACT_FRAGMENT_ROOTS.find(
    (name) => stripNamespace(name) === stripNamespace(rootEl.name)
  )
  if (!root) {
    throw new Error(
      `Unsupported contact fragment: root element is ${rootEl.name}`
    )
  }
  return CONTACT_FRAGMENT_READERS[root](rootEl)
}
