import {
  findConverterForDocument,
  findConverterForStandard,
  findStandardForDocument,
  MetadataStandard,
  readContactFragment,
} from './find-converter'
import { XmlParseError } from './xml-utils'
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

describe('readContactFragment', () => {
  it('reads an ISO 19139 contact', () => {
    expect(
      readContactFragment(`<gmd:CI_ResponsibleParty xmlns:gmd="http://www.isotc211.org/2005/gmd" xmlns:gco="http://www.isotc211.org/2005/gco">
  <gmd:individualName><gco:CharacterString>Bob TheGreat</gco:CharacterString></gmd:individualName>
  <gmd:organisationName><gco:CharacterString>MyOrganization</gco:CharacterString></gmd:organisationName>
  <gmd:contactInfo><gmd:CI_Contact><gmd:address><gmd:CI_Address>
    <gmd:electronicMailAddress><gco:CharacterString>bob@org.net</gco:CharacterString></gmd:electronicMailAddress>
  </gmd:CI_Address></gmd:address></gmd:CI_Contact></gmd:contactInfo>
  <gmd:role><gmd:CI_RoleCode codeListValue="pointOfContact"/></gmd:role>
</gmd:CI_ResponsibleParty>`)
    ).toMatchObject({
      firstName: 'Bob',
      lastName: 'TheGreat',
      email: 'bob@org.net',
      role: 'point_of_contact',
      organization: { name: 'MyOrganization' },
    })
  })
  it('reads a contact regardless of namespace prefixes', () => {
    expect(
      readContactFragment(`<CI_ResponsibleParty xmlns="http://www.isotc211.org/2005/gmd" xmlns:gco="http://www.isotc211.org/2005/gco">
  <individualName><gco:CharacterString>Bob TheGreat</gco:CharacterString></individualName>
  <role><CI_RoleCode codeListValue="author"/></role>
</CI_ResponsibleParty>`)
    ).toMatchObject({ firstName: 'Bob', lastName: 'TheGreat', role: 'author' })
  })
  it('reads an ISO 19115-3 contact', () => {
    expect(
      readContactFragment(`<cit:CI_Responsibility xmlns:cit="http://standards.iso.org/iso/19115/-3/cit/2.0" xmlns:gco="http://standards.iso.org/iso/19115/-3/gco/1.0">
  <cit:role><cit:CI_RoleCode codeListValue="pointOfContact">pointOfContact</cit:CI_RoleCode></cit:role>
  <cit:party><cit:CI_Organisation>
    <cit:name><gco:CharacterString>MyOrganization</gco:CharacterString></cit:name>
    <cit:contactInfo><cit:CI_Contact><cit:address><cit:CI_Address>
      <cit:electronicMailAddress><gco:CharacterString>bob@org.net</gco:CharacterString></cit:electronicMailAddress>
    </cit:CI_Address></cit:address></cit:CI_Contact></cit:contactInfo>
    <cit:individual><cit:CI_Individual>
      <cit:name><gco:CharacterString>Bob TheGreat</gco:CharacterString></cit:name>
    </cit:CI_Individual></cit:individual>
  </cit:CI_Organisation></cit:party>
</cit:CI_Responsibility>`)
    ).toMatchObject({
      firstName: 'Bob',
      lastName: 'TheGreat',
      email: 'bob@org.net',
      role: 'point_of_contact',
      organization: { name: 'MyOrganization' },
    })
  })
  it('gives precedence to standalone individuals over organisation members', () => {
    expect(
      readContactFragment(`<cit:CI_Responsibility xmlns:cit="http://standards.iso.org/iso/19115/-3/cit/2.0" xmlns:gco="http://standards.iso.org/iso/19115/-3/gco/1.0">
  <cit:role><cit:CI_RoleCode codeListValue="author">author</cit:CI_RoleCode></cit:role>
  <cit:party><cit:CI_Organisation>
    <cit:name><gco:CharacterString>MyOrganization</gco:CharacterString></cit:name>
    <cit:individual><cit:CI_Individual>
      <cit:name><gco:CharacterString>Bob TheGreat</gco:CharacterString></cit:name>
    </cit:CI_Individual></cit:individual>
  </cit:CI_Organisation></cit:party>
  <cit:party><cit:CI_Individual>
    <cit:name><gco:CharacterString>Alice Wonder</gco:CharacterString></cit:name>
  </cit:CI_Individual></cit:party>
</cit:CI_Responsibility>`)
    ).toMatchObject({ firstName: 'Alice', lastName: 'Wonder', role: 'author' })
  })
  it('reads an ISO 19115-3 contact holding only an organisation', () => {
    expect(
      readContactFragment(`<cit:CI_Responsibility xmlns:cit="http://standards.iso.org/iso/19115/-3/cit/2.0" xmlns:gco="http://standards.iso.org/iso/19115/-3/gco/1.0">
  <cit:role><cit:CI_RoleCode codeListValue="pointOfContact">pointOfContact</cit:CI_RoleCode></cit:role>
  <cit:party><cit:CI_Organisation>
    <cit:name><gco:CharacterString>MyOrganization</gco:CharacterString></cit:name>
    <cit:contactInfo><cit:CI_Contact><cit:address><cit:CI_Address>
      <cit:electronicMailAddress><gco:CharacterString>contact@org.net</gco:CharacterString></cit:electronicMailAddress>
    </cit:CI_Address></cit:address></cit:CI_Contact></cit:contactInfo>
  </cit:CI_Organisation></cit:party>
</cit:CI_Responsibility>`)
    ).toEqual({
      email: 'contact@org.net',
      organization: { name: 'MyOrganization', translations: {} },
      role: 'point_of_contact',
    })
  })
  it('fails on an ISO 19115-3 contact holding no party', () => {
    expect(() =>
      readContactFragment(
        '<cit:CI_Responsibility xmlns:cit="http://standards.iso.org/iso/19115/-3/cit/2.0"/>'
      )
    ).toThrow('Contact fragment holds no party')
  })
  it('fails on malformed XML', () => {
    expect(() => readContactFragment('<gmd:CI_ResponsibleParty>')).toThrow(
      XmlParseError
    )
  })
  it('fails on a fragment which is not a contact', () => {
    expect(() =>
      readContactFragment(
        '<gex:EX_Extent xmlns:gex="http://standards.iso.org/iso/19115/-3/gex/1.0"/>'
      )
    ).toThrow('root element is gex:EX_Extent')
  })
})
