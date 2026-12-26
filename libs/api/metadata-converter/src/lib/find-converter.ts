import { Iso19139Converter } from './iso19139'
import { BaseConverter } from './base.converter'
import { Iso191153Converter } from './iso19115-3'
import { DcatApConverter } from './dcat-ap'
import type { ContentType } from 'rdflib/lib/types'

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
  dcatContentType?: ContentType | null
): BaseConverter<string> {
  switch (standard) {
    case 'iso19115-3':
      return new Iso191153Converter()
    case 'iso19139':
      return new Iso19139Converter()
    case 'dcat-ap':
      return new DcatApConverter(dcatContentType as ContentType)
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
