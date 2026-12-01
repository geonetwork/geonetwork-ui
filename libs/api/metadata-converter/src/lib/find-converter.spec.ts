import {
  findConverterForDocument,
  findConverterForStandard,
  findStandardForDocument,
  MetadataStandard,
} from './find-converter'
import { Iso19139Converter } from './iso19139'
import { Iso191153Converter } from './iso19115-3'
import { DcatApConverter } from './dcat-ap'

const ISO19139 = '<?xml version="1.0"?><gmd:MD_Metadata/>'
const ISO191153 = '<?xml version="1.0"?><mdb:MD_Metadata/>'
const DCAT_TURTLE = '@prefix dcat: <http://www.w3.org/ns/dcat#> .'

describe('findStandardForDocument', () => {
  it('detects the standard of the document', () => {
    expect(findStandardForDocument(ISO19139)).toBe('iso19139')
    expect(findStandardForDocument(ISO191153)).toBe('iso19115-3')
    expect(findStandardForDocument(DCAT_TURTLE)).toBe('dcat-ap')
    expect(findStandardForDocument('<root/>')).toBe(null)
  })
})

describe('findConverterForDocument', () => {
  it('returns the converter for the standard of the document', () => {
    expect(findConverterForDocument(ISO19139)).toBeInstanceOf(Iso19139Converter)
    expect(findConverterForDocument(ISO191153)).toBeInstanceOf(
      Iso191153Converter
    )
    expect(findConverterForDocument(DCAT_TURTLE)).toBeInstanceOf(
      DcatApConverter
    )
    expect(() => findConverterForDocument('<root/>')).toThrow()
  })
})

describe('findConverterForStandard', () => {
  it('returns the converter for the standard', () => {
    expect(findConverterForStandard('iso19139')).toBeInstanceOf(
      Iso19139Converter
    )
    expect(findConverterForStandard('iso19115-3')).toBeInstanceOf(
      Iso191153Converter
    )
    expect(findConverterForStandard('dcat-ap')).toBeInstanceOf(DcatApConverter)
    expect(() =>
      findConverterForStandard('unknown' as MetadataStandard)
    ).toThrow()
  })

  it('passes the content type to the DCAT converter', () => {
    const converter = findConverterForStandard('dcat-ap', 'text/turtle')
    expect(converter['contentType']).toBe('text/turtle')
  })
})
