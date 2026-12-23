import { XmlElement } from '@rgrove/parse-xml'
import { getRootElement, parseXmlString } from '../xml-utils'
import LINKED_CONTACTS from '../fixtures/linked-contacts.iso19115-3.xml'
import {
  readContacts,
  readContactsForResource,
  readOwnerOrganization,
} from './read-parts'
import {
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { readKeywords } from '../iso19139/read-parts'
import {
  readAssociatedRecords,
  readDefaultLanguage,
  readFeatureTypeDescriptions,
  readSourceRecords,
  readOtherLanguages,
} from './read-parts'

describe('read parts', () => {
  describe('readContacts, readContactsForResource, readOwnerOrganization', () => {
    let contacts: Array<Individual>
    let contactsForResource: Array<Individual>
    let ownerOrg: Organization

    describe('all possible types of contacts', () => {
      beforeEach(() => {
        const withContacts = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:contact>
    <cit:CI_Responsibility>
      <cit:role>
        <cit:CI_RoleCode codeList="http://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#CI_RoleCode"
                 codeListValue="custodian"/>
      </cit:role>
      <cit:party>
        <cit:CI_Organisation>
          <cit:name>
            <gco:CharacterString>Direction Asset Management (SPW - Mobilité et Infrastructures - Direction Asset Management)</gco:CharacterString>
          </cit:name>
          <cit:contactInfo>
            <cit:CI_Contact>
              <cit:address>
                <cit:CI_Address>
                  <cit:deliveryPoint>
                    <gco:CharacterString>Boulevard du Nord, 8</gco:CharacterString>
                  </cit:deliveryPoint>
                  <cit:city>
                    <gco:CharacterString>Namur</gco:CharacterString>
                  </cit:city>
                  <cit:postalCode>
                    <gco:CharacterString>5000</gco:CharacterString>
                  </cit:postalCode>
                  <cit:country>
                    <gco:CharacterString>Belgique</gco:CharacterString>
                  </cit:country>
                  <cit:electronicMailAddress>
                    <gco:CharacterString>frederic.plumier@spw.wallonie.be</gco:CharacterString>
                  </cit:electronicMailAddress>
                </cit:CI_Address>
              </cit:address>
            </cit:CI_Contact>
          </cit:contactInfo>
          <cit:individual>
            <cit:CI_Individual>
              <cit:name>
                <gco:CharacterString>Frédéric Plumier</gco:CharacterString>
              </cit:name>
              <cit:positionName>
                <gco:CharacterString>Attaché</gco:CharacterString>
              </cit:positionName>
            </cit:CI_Individual>
          </cit:individual>
        </cit:CI_Organisation>
      </cit:party>
    </cit:CI_Responsibility>
  </mdb:contact>
  <mdb:contact>
    <cit:CI_Responsibility>
      <cit:role>
        <cit:CI_RoleCode 
          codeList="https://schemas.isotc211.org/19115/resources/Codelist/cat/codelists.xml#CI_RoleCode"
          codeListValue="owner"/>
      </cit:role>
      <cit:party>
        <cit:CI_Organisation>
          <cit:name>
            <gco:CharacterString>OpenWork Ltd</gco:CharacterString>
          </cit:name>
          <cit:contactInfo>
            <cit:CI_Contact>
              <cit:address>
                <cit:CI_Address>
                  <cit:electronicMailAddress>
                    <gco:CharacterString>name@email.org</gco:CharacterString>
                  </cit:electronicMailAddress>
                </cit:CI_Address>
              </cit:address>
            </cit:CI_Contact>
          </cit:contactInfo>
          <cit:individual>
            <cit:CI_Individual>
              <cit:name>
                <gco:CharacterString>Metadata Bob</gco:CharacterString>
              </cit:name>
              <cit:positionName gco:nilReason="missing">
                <gco:CharacterString/>
              </cit:positionName>
            </cit:CI_Individual>
          </cit:individual>
        </cit:CI_Organisation>
      </cit:party>
    </cit:CI_Responsibility>
  </mdb:contact>
  <mdb:contact>
    <cit:CI_Responsibility>
      <cit:role>
        <cit:CI_RoleCode
            codeList='https://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#CI_RoleCode'
            codeListValue='pointOfContact'>pointOfContact</cit:CI_RoleCode>
      </cit:role>
      <cit:party>
        <cit:CI_Organisation>
          <cit:name>
            <gco:CharacterString>MyOrganization</gco:CharacterString>
          </cit:name>
          <cit:contactInfo>
            <cit:CI_Contact>
              <cit:address>
                <cit:CI_Address>
                  <cit:electronicMailAddress>
                    <gco:CharacterString>bob@org.net</gco:CharacterString>
                  </cit:electronicMailAddress>
                </cit:CI_Address>
              </cit:address>
              <cit:onlineResource>
                <cit:CI_OnlineResource>
                  <cit:linkage>
                    <gco:CharacterString>https://www.my.org/info</gco:CharacterString>
                  </cit:linkage>
                </cit:CI_OnlineResource>
              </cit:onlineResource>
            </cit:CI_Contact>
          </cit:contactInfo>
          <cit:individual>
            <cit:CI_Individual>
              <cit:name>
                <gco:CharacterString>Bob TheGreat</gco:CharacterString>
              </cit:name>
              <cit:positionName>
                <gco:CharacterString>developer</gco:CharacterString>
              </cit:positionName>
            </cit:CI_Individual>
          </cit:individual>
        </cit:CI_Organisation>
      </cit:party>
    </cit:CI_Responsibility>
  </mdb:contact>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:citation>
        <cit:CI_Citation>
          <cit:citedResponsibleParty>
            <cit:CI_Responsibility>
              <cit:role>
                <cit:CI_RoleCode 
                  codeList="https://schemas.isotc211.org/19115/resources/Codelist/cat/codelists.xml#CI_RoleCode" 
                  codeListValue="author"/>
              </cit:role>
              <cit:party>
                <cit:CI_Organisation>
                  <cit:name>
                    <gco:CharacterString>OpenWork Ltd</gco:CharacterString>
                  </cit:name>
                  <cit:contactInfo>
                    <cit:CI_Contact>
                      <cit:address>
                        <cit:CI_Address>
                          <cit:electronicMailAddress>
                            <gco:CharacterString>info@openwork.nz</gco:CharacterString>
                          </cit:electronicMailAddress>
                        </cit:CI_Address>
                      </cit:address>
                    </cit:CI_Contact>
                  </cit:contactInfo>
                </cit:CI_Organisation>
              </cit:party>
            </cit:CI_Responsibility>
          </cit:citedResponsibleParty>
          <cit:citedResponsibleParty>
            <cit:CI_Responsibility>
              <cit:role>
               <cit:CI_RoleCode 
                 codeList="https://schemas.isotc211.org/19115/resources/Codelist/cat/codelists.xml#CI_RoleCode" 
                 codeListValue="publisher"/>
              </cit:role>
              <cit:party>
                <cit:CI_Individual>
                  <cit:name>
                    <gco:CharacterString>Byron Cochrane</gco:CharacterString>
                  </cit:name>
                  <cit:contactInfo>
                    <cit:CI_Contact>
                      <cit:address>
                        <cit:CI_Address>
                          <cit:electronicMailAddress>
                            <gco:CharacterString>byron@openwork.nz</gco:CharacterString>
                          </cit:electronicMailAddress>
                        </cit:CI_Address>
                      </cit:address>
                    </cit:CI_Contact>
                  </cit:contactInfo>
                </cit:CI_Individual>
              </cit:party>
            </cit:CI_Responsibility>
          </cit:citedResponsibleParty>
        </cit:CI_Citation>
      </mri:citation>
      <mri:pointOfContact>
        <cit:CI_Responsibility>
          <cit:role>
            <cit:CI_RoleCode codeList="http://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#CI_RoleCode"
                             codeListValue="pointOfContact"/>
          </cit:role>
          <cit:party>
            <cit:CI_Organisation>
              <cit:name>
                <gco:CharacterString>Helpdesk carto du SPW (SPW - Secrétariat général - SPW Digital - Département de la Géomatique - Direction de l'Intégration des géodonnées)</gco:CharacterString>
              </cit:name>
              <cit:contactInfo>
                <cit:CI_Contact>
                  <cit:address>
                    <cit:CI_Address>
                      <cit:electronicMailAddress>
                        <gco:CharacterString>helpdesk.carto@spw.wallonie.be</gco:CharacterString>
                      </cit:electronicMailAddress>
                    </cit:CI_Address>
                  </cit:address>
                </cit:CI_Contact>
              </cit:contactInfo>
            </cit:CI_Organisation>
          </cit:party>
        </cit:CI_Responsibility>
      </mri:pointOfContact>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
  <mdb:distributionInfo>
    <mrd:MD_Distribution>
      <mrd:distributor>
        <mrd:MD_Distributor>
          <mrd:distributorContact>
            <cit:CI_Responsibility>
              <cit:role>
                <cit:CI_RoleCode 
                  codeList='https://schemas.isotc211.org/19115/resources/Codelist/cat/codelists.xml#CI_RoleCode'
                  codeListValue='distributor'/>
              </cit:role>
              <cit:party>
                <cit:CI_Organisation>
                  <cit:name>
                    <gco:CharacterString>OpenWork Ltd</gco:CharacterString>
                  </cit:name>
                  <cit:contactInfo>
                    <cit:CI_Contact>
                      <cit:address>
                        <cit:CI_Address>
                          <cit:electronicMailAddress>
                            <gco:CharacterString>info@openwork.nz</gco:CharacterString>
                          </cit:electronicMailAddress>
                        </cit:CI_Address>
                      </cit:address>
                    </cit:CI_Contact>
                  </cit:contactInfo>
                </cit:CI_Organisation>
              </cit:party>
            </cit:CI_Responsibility>
          </mrd:distributorContact>
        </mrd:MD_Distributor>
      </mrd:distributor>
    </mrd:MD_Distribution>
  </mdb:distributionInfo>
</mdb:MD_Metadata>`)
        )
        contacts = readContacts(withContacts)
        contactsForResource = readContactsForResource(withContacts)
        ownerOrg = readOwnerOrganization(withContacts)
      })

      it('root contacts are for record', () => {
        expect(contacts).toEqual([
          {
            firstName: 'Frédéric',
            lastName: 'Plumier',
            position: 'Attaché',
            email: 'frederic.plumier@spw.wallonie.be',
            address: 'Boulevard du Nord, 8, Namur, 5000, Belgique',
            organization: {
              name: 'Direction Asset Management (SPW - Mobilité et Infrastructures - Direction Asset Management)',
              translations: {},
            },
            role: 'custodian',
          },
          {
            email: 'name@email.org',
            firstName: 'Metadata',
            lastName: 'Bob',
            organization: {
              name: 'OpenWork Ltd',
              translations: {},
            },
            role: 'owner',
          },
          {
            email: 'bob@org.net',
            firstName: 'Bob',
            lastName: 'TheGreat',
            organization: {
              name: 'MyOrganization',
              website: new URL('https://www.my.org/info'),
              translations: {},
            },
            position: 'developer',
            role: 'point_of_contact',
          },
        ])
      })
      it('point of contact, citation and distribution are contacts for resource', () => {
        expect(contactsForResource).toEqual([
          {
            email: 'info@openwork.nz',
            organization: {
              name: 'OpenWork Ltd',
              translations: {},
            },
            role: 'author',
          },
          {
            firstName: 'Byron',
            lastName: 'Cochrane',
            email: 'byron@openwork.nz',
            organization: {
              name: 'Missing Organization',
              translations: {},
            },
            role: 'publisher',
          },
          {
            email: 'helpdesk.carto@spw.wallonie.be',
            organization: {
              name: "Helpdesk carto du SPW (SPW - Secrétariat général - SPW Digital - Département de la Géomatique - Direction de l'Intégration des géodonnées)",
              translations: {},
            },
            role: 'point_of_contact',
          },
          {
            email: 'info@openwork.nz',
            organization: {
              name: 'OpenWork Ltd',
              translations: {},
            },
            role: 'distributor',
          },
        ])
      })
      it('owner organization is organization of the first point of contact for the record', () => {
        expect(ownerOrg).toEqual({
          name: 'MyOrganization',
          website: new URL('https://www.my.org/info'),
          translations: {},
        })
      })
    })
  })
  describe('readKeywords', () => {
    it('reads keywords', () => {
      const withKeywords = getRootElement(
        parseXmlString(`
<mdb:MD_Metadata>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:descriptiveKeywords>
          <mri:MD_Keywords>
              <mri:keyword gco:nilReason="missing" xsi:type="lan:PT_FreeText_PropertyType">
                  <gcx:Anchor xlink:href="https://vocab.ifremer.fr/scheme/SXT/odatis_centre_donnees/1500646c-46f5-4da2-b6b2-2bfa6eb9415d">CDS-SAT-AVISO</gcx:Anchor>
                  <lan:PT_FreeText>
                      <lan:textGroup>
                          <lan:LocalisedCharacterString locale="#FR">CDS-SAT-AVISO</lan:LocalisedCharacterString>
                      </lan:textGroup>
                      <lan:textGroup>
                          <lan:LocalisedCharacterString locale="#EN">CDS-SAT-AVISO</lan:LocalisedCharacterString>
                      </lan:textGroup>
                  </lan:PT_FreeText>
              </mri:keyword>
              <mri:type>
                  <mri:MD_KeywordTypeCode codeList="http://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#MD_KeywordTypeCode" codeListValue="theme" />
              </mri:type>   
        </mri:MD_Keywords>
      </mri:descriptiveKeywords>
      <mri:descriptiveKeywords>
                <mri:MD_Keywords>
                    <mri:keyword gco:nilReason="missing" xsi:type="lan:PT_FreeText_PropertyType">
                        <gcx:Anchor xlink:href="https://vocab.ifremer.fr/scheme/SXT/type_jeux_donnee/69c1d1e8-df22-458c-8daa-34c67bfb3f8d">Données d'observation</gcx:Anchor>
                        <lan:PT_FreeText>
                            <lan:textGroup>
                                <lan:LocalisedCharacterString locale="#FR">Données d'observation</lan:LocalisedCharacterString>
                            </lan:textGroup>
                            <lan:textGroup>
                                <lan:LocalisedCharacterString locale="#EN">Observational data</lan:LocalisedCharacterString>
                            </lan:textGroup>
                        </lan:PT_FreeText>
                    </mri:keyword>
                    </mri:MD_Keywords>
                    </mri:descriptiveKeywords>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
      )
      const keywords = readKeywords(withKeywords)
      expect(keywords).toEqual([
        {
          label: 'CDS-SAT-AVISO',
          translations: {
            label: {
              en: 'CDS-SAT-AVISO',
              fr: 'CDS-SAT-AVISO',
            },
          },
          type: 'theme',
        },
        {
          label: "Données d'observation",
          translations: {
            label: {
              en: 'Observational data',
              fr: "Données d'observation",
            },
          },
          type: 'other',
        },
      ])
    })
  })
  describe('readDefaultLanguage, readOtherLanguages', () => {
    it('should read default language only', () => {
      const xml = parseXmlString(`
<mdb:MD_Metadata>
<mdb:defaultLocale>
<gmd:LanguageCode codeListValue="fre"/>
</mdb:defaultLocale>
</mdb:MD_Metadata>`)
      const root = getRootElement(xml)

      expect(readDefaultLanguage(root)).toBe('fr')
      expect(readOtherLanguages(root)).toEqual([])
    })

    it('should read other languages along with default', () => {
      const xml = parseXmlString(`
<mdb:MD_Metadata>
  <mdb:defaultLocale>
    <gmd:LanguageCode codeListValue="fre" />
  </mdb:defaultLocale>
  <mdb:otherLocale>
    <gmd:LanguageCode codeListValue="eng" />
  </mdb:otherLocale>
  <mdb:otherLocale>
    <gmd:LanguageCode codeListValue="spa" />
  </mdb:otherLocale>
</mdb:MD_Metadata>`)
      const root = getRootElement(xml)

      expect(readDefaultLanguage(root)).toBe('fr')
      expect(readOtherLanguages(root)).toEqual(['en', 'es'])
    })

    it('should keep the unsupported languages in ISO3 format', () => {
      const xml = parseXmlString(`
<mdb:MD_Metadata>
  <mdb:defaultLocale>
    <gmd:LanguageCode codeListValue="fre" />
  </mdb:defaultLocale>
  <mdb:otherLocale>
    <gmd:LanguageCode codeListValue="eng" />
  </mdb:otherLocale>
  <mdb:otherLocale>
    <gmd:LanguageCode codeListValue="spa" />
  </mdb:otherLocale>
  <mdb:otherLocale>
    <gmd:LanguageCode codeListValue="aar" />
  </mdb:otherLocale>
</mdb:MD_Metadata>`)
      const root = getRootElement(xml)

      expect(readOtherLanguages(root)).toEqual(['en', 'es', 'aar'])
    })
  })
  describe('readSourceRecords', () => {
    describe('no source elements present', () => {
      it('returns an empty array', () => {
        const root = getRootElement(parseXmlString(`<mdb:MD_Metadata/>`))
        expect(readSourceRecords(root)).toEqual([])
      })
    })
    describe('source with uuidref only', () => {
      it('returns a source with only uuid', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:resourceLineage>
    <mrl:LI_Lineage>
      <mrl:source uuidref="abc-123"/>
    </mrl:LI_Lineage>
  </mdb:resourceLineage>
</mdb:MD_Metadata>`)
        )
        expect(readSourceRecords(root)).toEqual([{ uuid: 'abc-123' }])
      })
    })
    describe('source with xlink:href only', () => {
      it('returns a source with only href', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:resourceLineage>
    <mrl:LI_Lineage>
      <mrl:source xlink:href="https://example.com/source"/>
    </mrl:LI_Lineage>
  </mdb:resourceLineage>
</mdb:MD_Metadata>`)
        )
        expect(readSourceRecords(root)).toEqual([
          { href: 'https://example.com/source' },
        ])
      })
    })
    describe('source with uuidref, xlink:title and xlink:href', () => {
      it('returns a source with uuid, title and href', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:resourceLineage>
    <mrl:LI_Lineage>
      <mrl:source uuidref="abc-123" xlink:title="My Source" xlink:href="https://example.com/source"/>
    </mrl:LI_Lineage>
  </mdb:resourceLineage>
</mdb:MD_Metadata>`)
        )
        expect(readSourceRecords(root)).toEqual([
          {
            uuid: 'abc-123',
            title: 'My Source',
            href: 'https://example.com/source',
          },
        ])
      })
    })
    describe('multiple sources', () => {
      it('returns all sources', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:resourceLineage>
    <mrl:LI_Lineage>
      <mrl:source uuidref="uuid-1" xlink:title="Source One"/>
      <mrl:source uuidref="uuid-2"/>
    </mrl:LI_Lineage>
  </mdb:resourceLineage>
</mdb:MD_Metadata>`)
        )
        expect(readSourceRecords(root)).toEqual([
          { uuid: 'uuid-1', title: 'Source One' },
          { uuid: 'uuid-2' },
        ])
      })
    })
  })
  describe('readAssociatedRecords', () => {
    describe('no associatedResource elements present', () => {
      it('returns an empty array', () => {
        const root = getRootElement(parseXmlString(`<mdb:MD_Metadata/>`))
        expect(readAssociatedRecords(root)).toEqual([])
      })
    })
    describe('one associatedResource with uuidref and type', () => {
      it('returns the association', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:associatedResource>
        <mri:MD_AssociatedResource>
          <mri:associationType>
            <mri:DS_AssociationTypeCode codeListValue="crossReference"/>
          </mri:associationType>
          <mri:metadataReference uuidref="abc-123"/>
        </mri:MD_AssociatedResource>
      </mri:associatedResource>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
        )
        expect(readAssociatedRecords(root)).toEqual([
          { uniqueIdentifier: 'abc-123', associationType: 'crossReference' },
        ])
      })
    })
    describe('missing uuidref', () => {
      it('ignores the association', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:associatedResource>
        <mri:MD_AssociatedResource>
          <mri:associationType>
            <mri:DS_AssociationTypeCode codeListValue="crossReference"/>
          </mri:associationType>
        </mri:MD_AssociatedResource>
      </mri:associatedResource>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
        )
        expect(readAssociatedRecords(root)).toEqual([])
      })
    })
    describe('missing association type', () => {
      it('ignores the association', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:associatedResource>
        <mri:MD_AssociatedResource>
          <mri:metadataReference uuidref="abc-123"/>
        </mri:MD_AssociatedResource>
      </mri:associatedResource>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
        )
        expect(readAssociatedRecords(root)).toEqual([])
      })
    })
    describe('multiple associatedResource elements', () => {
      it('returns all associations, in order', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:associatedResource>
        <mri:MD_AssociatedResource>
          <mri:associationType>
            <mri:DS_AssociationTypeCode codeListValue="crossReference"/>
          </mri:associationType>
          <mri:metadataReference uuidref="uuid-1"/>
        </mri:MD_AssociatedResource>
      </mri:associatedResource>
      <mri:associatedResource>
        <mri:MD_AssociatedResource>
          <mri:associationType>
            <mri:DS_AssociationTypeCode codeListValue="largerWorkCitation"/>
          </mri:associationType>
          <mri:metadataReference uuidref="uuid-2"/>
        </mri:MD_AssociatedResource>
      </mri:associatedResource>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
        )
        expect(readAssociatedRecords(root)).toEqual([
          { uniqueIdentifier: 'uuid-1', associationType: 'crossReference' },
          { uniqueIdentifier: 'uuid-2', associationType: 'largerWorkCitation' },
        ])
      })
    })
  })
  describe('readFeatureTypeDescriptions', () => {
    function readFromFeatureType(featureTypeXml: string) {
      return readFeatureTypeDescriptions(
        getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:contentInfo>
    <mrc:MD_FeatureCatalogue>
      <mrc:featureCatalogue>
        <gfc:FC_FeatureCatalogue>
          <gfc:featureType>
            <gfc:FC_FeatureType>
${featureTypeXml}
            </gfc:FC_FeatureType>
          </gfc:featureType>
        </gfc:FC_FeatureCatalogue>
      </mrc:featureCatalogue>
    </mrc:MD_FeatureCatalogue>
  </mdb:contentInfo>
</mdb:MD_Metadata>`)
        )
      )
    }

    describe('no feature catalog present', () => {
      it('returns an empty array', () => {
        const root = getRootElement(parseXmlString(`<mdb:MD_Metadata/>`))
        expect(readFeatureTypeDescriptions(root)).toEqual([])
      })
    })
    describe('feature type with name and description', () => {
      it('reads typeName and definition as description', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>my feature type</gfc:typeName>
              <gfc:definition>
                <gco:CharacterString>Feature type description</gco:CharacterString>
              </gfc:definition>`)
        ).toEqual([
          {
            name: 'my feature type',
            description: 'Feature type description',
            attributes: [],
          },
        ])
      })
    })
    describe('feature type without definition', () => {
      it('leaves the description out', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>my feature type</gfc:typeName>`)
        ).toEqual([{ name: 'my feature type', attributes: [] }])
      })
    })
    describe('feature type and attribute with designation', () => {
      it('reads designation as label', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>roads</gfc:typeName>
              <gfc:isAbstract>
                <gco:Boolean>false</gco:Boolean>
              </gfc:isAbstract>
              <gfc:designation>
                <gco:CharacterString>Routes</gco:CharacterString>
              </gfc:designation>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>id</gfc:memberName>
                  <gfc:cardinality gco:nilReason="missing"/>
                  <gfc:designation>
                    <gco:CharacterString>Identifiant</gco:CharacterString>
                  </gfc:designation>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)
        ).toEqual([
          {
            name: 'roads',
            label: 'Routes',
            attributes: [{ name: 'id', label: 'Identifiant' }],
          },
        ])
      })
    })
    describe('attributes with plain text memberName and CharacterString valueType', () => {
      it('reads name, code, description and type', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>ft</gfc:typeName>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>Some attribute name</gfc:memberName>
                  <gfc:definition>
                    <gco:CharacterString>Description textuelle de la donnée.</gco:CharacterString>
                  </gfc:definition>
                  <gfc:code>
                    <gco:CharacterString>ID_ZONE</gco:CharacterString>
                  </gfc:code>
                  <gfc:valueType>
                    <gco:TypeName>
                      <gco:aName>
                        <gco:CharacterString>VARCHAR</gco:CharacterString>
                      </gco:aName>
                    </gco:TypeName>
                  </gfc:valueType>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)[0].attributes
        ).toEqual([
          {
            name: 'Some attribute name',
            description: 'Description textuelle de la donnée.',
            code: 'ID_ZONE',
            type: 'VARCHAR',
          },
        ])
      })
    })
    describe('attributes with LocalName memberName and valueType', () => {
      it('reads name and type from gco:LocalName', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>ft</gfc:typeName>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>
                    <gco:LocalName>Some attribute name</gco:LocalName>
                  </gfc:memberName>
                  <gfc:valueType>
                    <gco:TypeName>
                      <gco:aName>
                        <gco:LocalName codeSpace="http://w3.org">VARCHAR</gco:LocalName>
                      </gco:aName>
                    </gco:TypeName>
                  </gfc:valueType>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)[0].attributes
        ).toEqual([
          {
            name: 'Some attribute name',
            type: 'VARCHAR',
          },
        ])
      })
    })
    describe('attribute with listed values', () => {
      it('reads code and label, skipping empty values', () => {
        expect(
          readFromFeatureType(`
              <gfc:typeName>ft</gfc:typeName>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>landcover</gfc:memberName>
                  <gfc:listedValue>
                    <gfc:FC_ListedValue>
                      <gfc:label>
                        <gco:CharacterString>Forêt dense</gco:CharacterString>
                      </gfc:label>
                      <gfc:code>
                        <gco:CharacterString>1</gco:CharacterString>
                      </gfc:code>
                    </gfc:FC_ListedValue>
                  </gfc:listedValue>
                  <gfc:listedValue>
                    <gfc:FC_ListedValue>
                      <gfc:label>
                        <gco:CharacterString>Prairie</gco:CharacterString>
                      </gfc:label>
                    </gfc:FC_ListedValue>
                  </gfc:listedValue>
                  <gfc:listedValue>
                    <gfc:FC_ListedValue>
                      <gfc:label gco:nilReason="missing">
                        <gco:CharacterString />
                      </gfc:label>
                      <gfc:code gco:nilReason="missing">
                        <gco:CharacterString />
                      </gfc:code>
                    </gfc:FC_ListedValue>
                  </gfc:listedValue>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)[0].attributes[0].values
        ).toEqual([
          { value: '1', label: 'Forêt dense' },
          { value: '', label: 'Prairie' },
        ])
      })
    })
    describe('attribute without listed values', () => {
      it('does not set values', () => {
        const [attribute] = readFromFeatureType(`
              <gfc:typeName>ft</gfc:typeName>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>objectid</gfc:memberName>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)[0].attributes
        expect(attribute).not.toHaveProperty('values')
      })
    })
    describe('listed value with definition', () => {
      it('reads the definition as description', () => {
        const [attribute] = readFromFeatureType(`
              <gfc:typeName>ft</gfc:typeName>
              <gfc:carrierOfCharacteristics>
                <gfc:FC_FeatureAttribute>
                  <gfc:memberName>landcover</gfc:memberName>
                  <gfc:listedValue>
                    <gfc:FC_ListedValue>
                      <gfc:label>
                        <gco:CharacterString>Forêt dense</gco:CharacterString>
                      </gfc:label>
                      <gfc:code>
                        <gco:CharacterString>1</gco:CharacterString>
                      </gfc:code>
                      <gfc:definition>
                        <gco:CharacterString>Couvert forestier supérieur à 80%</gco:CharacterString>
                      </gfc:definition>
                    </gfc:FC_ListedValue>
                  </gfc:listedValue>
                </gfc:FC_FeatureAttribute>
              </gfc:carrierOfCharacteristics>`)[0].attributes
        expect(attribute.values).toStrictEqual([
          {
            value: '1',
            label: 'Forêt dense',
            description: 'Couvert forestier supérieur à 80%',
          },
        ])
      })
    })
    describe('multiple feature types', () => {
      it('returns all feature types', () => {
        const root = getRootElement(
          parseXmlString(`
<mdb:MD_Metadata>
  <mdb:contentInfo>
    <mrc:MD_FeatureCatalogue>
      <mrc:featureCatalogue>
        <gfc:FC_FeatureCatalogue>
          <gfc:featureType>
            <gfc:FC_FeatureType>
              <gfc:typeName>first</gfc:typeName>
            </gfc:FC_FeatureType>
          </gfc:featureType>
          <gfc:featureType>
            <gfc:FC_FeatureType>
              <gfc:typeName>second</gfc:typeName>
            </gfc:FC_FeatureType>
          </gfc:featureType>
        </gfc:FC_FeatureCatalogue>
      </mrc:featureCatalogue>
    </mrc:MD_FeatureCatalogue>
  </mdb:contentInfo>
</mdb:MD_Metadata>`)
        )
        expect(
          readFeatureTypeDescriptions(root).map(
            (featureType) => featureType.name
          )
        ).toEqual(['first', 'second'])
      })
    })
  })

  describe('linked contacts', () => {
    let recordRootEl: XmlElement
    beforeEach(() => {
      recordRootEl = getRootElement(parseXmlString(LINKED_CONTACTS))
    })
    it('reads the XLink of linked contacts, keeping only the first party of a linked responsibility', () => {
      const contacts = readContacts(recordRootEl)
      expect(contacts).toEqual([
        expect.objectContaining({
          firstName: 'Claire',
          role: 'point_of_contact',
          linkTo:
            'local://srv/api/registries/entries/entry-6?lang=fre&process=cit:role/cit:CI_RoleCode/@codeListValue~pointOfContact&schema=iso19115-3.2018',
        }),
        expect.objectContaining({ role: 'author' }),
        {
          email: 'missing@missing.com',
          role: 'owner',
          organization: { name: null, translations: {} },
          linkTo:
            'local://srv/api/registries/entries/does-not-exist?lang=fre&process=cit:role/cit:CI_RoleCode/@codeListValue~owner&schema=iso19115-3.2018',
        },
      ])
      expect(contacts[1]).not.toHaveProperty('linkTo')
      expect(readContactsForResource(recordRootEl)).toEqual([
        expect.objectContaining({
          role: 'owner',
          linkTo:
            'local://srv/api/registries/entries/entry-7?lang=fre&process=cit:role/cit:CI_RoleCode/@codeListValue~owner&schema=iso19115-3.2018',
        }),
      ])
    })
    it('reads the XLink of a linked cited responsible party', () => {
      const rootEl = getRootElement(
        parseXmlString(`<mdb:MD_Metadata xmlns:mdb="http://standards.iso.org/iso/19115/-3/mdb/2.0" xmlns:cit="http://standards.iso.org/iso/19115/-3/cit/2.0" xmlns:gco="http://standards.iso.org/iso/19115/-3/gco/1.0" xmlns:mri="http://standards.iso.org/iso/19115/-3/mri/1.0" xmlns:xlink="http://www.w3.org/1999/xlink">
  <mdb:identificationInfo>
    <mri:MD_DataIdentification>
      <mri:citation>
        <cit:CI_Citation>
          <cit:citedResponsibleParty xlink:href="local://srv/api/registries/entries/entry-8">
            <cit:CI_Responsibility>
              <cit:role>
                <cit:CI_RoleCode codeList="https://standards.iso.org/iso/19115/resources/Codelists/cat/codelists.xml#CI_RoleCode" codeListValue="originator">originator</cit:CI_RoleCode>
              </cit:role>
              <cit:party>
                <cit:CI_Individual>
                  <cit:name>
                    <gco:CharacterString>Paul Lefèvre</gco:CharacterString>
                  </cit:name>
                </cit:CI_Individual>
              </cit:party>
            </cit:CI_Responsibility>
          </cit:citedResponsibleParty>
        </cit:CI_Citation>
      </mri:citation>
    </mri:MD_DataIdentification>
  </mdb:identificationInfo>
</mdb:MD_Metadata>`)
      )
      expect(readContactsForResource(rootEl)).toEqual([
        expect.objectContaining({
          firstName: 'Paul',
          role: 'originator',
          linkTo: 'local://srv/api/registries/entries/entry-8',
        }),
      ])
    })
  })
})
