import {
  findChildElement,
  findChildrenElement,
  findNestedElement,
  findNestedElements,
  findParent,
  readAttribute,
  readText,
  XmlElement,
} from '../xml-utils'
import {
  ChainableFunction,
  combine,
  fallback,
  filterArray,
  flattenArray,
  getAtIndex,
  map,
  mapArray,
  pipe,
} from '../function-utils'
import {
  extractAssociatedRecords,
  extractCharacterString,
  extractDatasetOnlineResources,
  extractDateTime,
  extractSourceRecords,
  extractLocalizedCharacterString,
  extractReuseOnlineResources,
  extractRole,
  extractServiceOnlineResources,
  extractUrl,
  findIdentification,
} from '../iso19139/read-parts'
import { getRoleFromContactLink } from '../iso19139/utils/role.mapper'
import {
  AssociatedRecord,
  DatasetFeatureAttribute,
  DatasetFeatureAttributeValue,
  DatasetFeatureType,
  Individual,
  LanguageCode,
  SourceRecord,
  OnlineResource,
  Organization,
  OrganizationTranslations,
  RecordKind,
  RecordTranslations,
  ReuseType,
  Role,
} from '@geonetwork-ui/common/domain/model/record'
import { matchMimeType } from '../common/distribution.mapper'
import { fullNameToParts } from '../iso19139/utils/individual-name'
import { toLang2 } from '@geonetwork-ui/util/i18n/language-codes'
import { getResourceType, getReuseType } from '../common/resource-types'

export function readKind(rootEl: XmlElement): RecordKind {
  return pipe(
    findNestedElement(
      'mdb:metadataScope',
      'mdb:MD_MetadataScope',
      'mdb:resourceScope',
      'mcc:MD_ScopeCode'
    ),
    readAttribute('codeListValue'),
    map((scopeCode): RecordKind => getResourceType(scopeCode))
  )(rootEl)
}

export function findDistribution() {
  return findNestedElement('mdb:distributionInfo', 'mrd:MD_Distribution')
}

// from cit:CI_Organisation
export function extractOrganization(): ChainableFunction<
  XmlElement,
  Organization
> {
  const getUrl = pipe(
    findNestedElements(
      'cit:contactInfo',
      'cit:CI_Contact',
      'cit:onlineResource',
      'cit:CI_OnlineResource',
      'cit:linkage'
    ),
    getAtIndex(0),
    extractUrl()
  )
  return pipe(
    combine(
      pipe(
        findChildElement('cit:name', false),
        extractLocalizedCharacterString<OrganizationTranslations>('name')
      ),
      getUrl
    ),
    map(([[name, translations], website]) => ({
      name,
      ...(website && { website }),
      translations,
    }))
  )
}

// from cit:CI_Individual or cit:CI_Organisation
export function extractIndividual(
  role: Role,
  organization?: Organization,
  orgContact?: Individual
): ChainableFunction<XmlElement, Individual> {
  const getPosition = pipe(
    findChildElement('cit:positionName'),
    extractCharacterString()
  )
  const getNameParts = pipe(
    findChildElement('cit:name'),
    extractCharacterString(),
    map((fullName) => {
      if (!fullName) return []
      return fullNameToParts(fullName)
    })
  )
  const getContact = findNestedElement('cit:contactInfo', 'cit:CI_Contact')
  const getAddressRoot = pipe(
    getContact,
    findNestedElement('cit:address', 'cit:CI_Address')
  )
  const getAddress = pipe(
    getAddressRoot,
    combine(
      pipe(
        findChildElement('cit:deliveryPoint', false),
        extractCharacterString()
      ),
      pipe(findChildElement('cit:city', false), extractCharacterString()),
      pipe(findChildElement('cit:postalCode', false), extractCharacterString()),
      pipe(findChildElement('cit:country', false), extractCharacterString())
    ),
    map((parts) => parts.filter((p) => !!p).join(', '))
  )
  const getPhone = pipe(
    getContact,
    findNestedElement('cit:phone', 'cit:CI_Telephone', 'cit:number'),
    extractCharacterString()
  )
  const getEmail = pipe(
    getAddressRoot,
    findChildElement('cit:electronicMailAddress', false),
    extractCharacterString()
  )
  const defaultOrg: Organization = {
    name: 'Missing Organization',
    translations: {},
  }

  let defaultIndividual: Partial<Individual> = {}
  if (orgContact) {
    defaultIndividual = {
      email: orgContact.email,
      ...(orgContact.address && { address: orgContact.address }),
      ...(orgContact.phone && { phone: orgContact.phone }),
      ...(orgContact.position && { position: orgContact.position }),
      organization,
    }
  }

  return pipe(
    combine(getPosition, getNameParts, getEmail, getAddress, getPhone),
    map(([position, [firstName, lastName], email, address, phone]) => ({
      ...defaultIndividual,
      email: email || defaultIndividual.email || 'missing@missing.com',
      role,
      organization: organization || defaultOrg,
      ...(position && { position }),
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(address && { address }),
      ...(phone && { phone }),
    }))
  )
}

// from cit:CI_Organisation
export function extractOrganizationIndividuals(
  role: Role
): ChainableFunction<XmlElement, Array<Individual>> {
  return pipe(
    combine(
      extractOrganization(),
      extractIndividual(role),
      findNestedElements('cit:individual', 'cit:CI_Individual')
    ),
    map(([org, orgContact, els]) =>
      els.length
        ? els.map((el) => extractIndividual(role, org, orgContact)(el))
        : [
            {
              email: orgContact.email,
              ...(orgContact.address && { address: orgContact.address }),
              ...(orgContact.phone && { phone: orgContact.phone }),
              ...(orgContact.position && { position: orgContact.position }),
              organization: org,
              role,
            },
          ]
    )
  )
}

// from cit:CI_Responsibility
export function extractIndividuals(): ChainableFunction<
  XmlElement,
  Array<Individual>
> {
  const getRole = pipe(findChildElement('cit:role'), extractRole())
  const getIndividuals = pipe(
    combine(getRole, findNestedElements('cit:party', 'cit:CI_Individual')),
    ([role, els]) => els.map(extractIndividual(role))
  )
  const getOrgIndividuals = pipe(
    combine(getRole, findNestedElements('cit:party', 'cit:CI_Organisation')),
    map(([role, els]) => els.map(extractOrganizationIndividuals(role))),
    flattenArray()
  )

  return pipe(combine(getIndividuals, getOrgIndividuals), flattenArray())
}

export function readUniqueIdentifier(rootEl: XmlElement): string {
  return pipe(
    findNestedElement(
      'mdb:metadataIdentifier',
      'mcc:MD_Identifier',
      'mcc:code'
    ),
    extractCharacterString()
  )(rootEl)
}

export function readOwnerOrganization(rootEl: XmlElement): Organization {
  const contacts = readContacts(rootEl)
  const contactsForResource = readContactsForResource(rootEl)
  const pointOfContact = contacts.filter(
    (c) => c.role === 'point_of_contact'
  )[0]
  return (pointOfContact || contacts[0] || contactsForResource[0])?.organization
}

// from mdb:contact, mri:pointOfContact, cit:citedResponsibleParty, mrd:distributorContact
function extractContacts(): ChainableFunction<XmlElement, Array<Individual>> {
  return pipe(
    combine(
      pipe(
        findChildElement('cit:CI_Responsibility', false),
        extractIndividuals()
      ),
      readAttribute('xlink:href')
    ),
    // A linked contact is written back as a single link, so only its first party is kept. An unresolved link has
    // no party, and is kept as an empty contact with the role of its link so that it is written back.
    map(([individuals, linkTo]): Individual[] => {
      if (!linkTo) return individuals
      const [
        individual = {
          email: 'missing@missing.com',
          role: getRoleFromContactLink(linkTo),
          organization: { name: null, translations: {} },
        },
      ] = individuals
      return [{ ...individual, linkTo }]
    })
  )
}

export function readContacts(rootEl: XmlElement): Individual[] {
  return pipe(
    findChildrenElement('mdb:contact', false),
    mapArray(extractContacts()),
    flattenArray()
  )(rootEl)
}

export function readContactsForResource(rootEl: XmlElement): Individual[] {
  return pipe(
    combine(
      pipe(
        findIdentification(),
        findNestedElements(
          'mri:citation',
          'cit:CI_Citation',
          'cit:citedResponsibleParty'
        )
      ),
      pipe(
        findIdentification(),
        findChildrenElement('mri:pointOfContact', false)
      ),
      pipe(findDistribution(), findChildrenElement('mrd:distributorContact'))
    ),
    flattenArray(),
    mapArray(extractContacts()),
    flattenArray()
  )(rootEl)
}

export function readLandingPage(rootEl: XmlElement): URL {
  return pipe(
    findNestedElement(
      'mdb:metadataLinkage',
      'cit:CI_OnlineResource',
      'cit:linkage'
    ),
    extractUrl()
  )(rootEl)
}

export function readLineage(
  rootEl: XmlElement,
  translations: RecordTranslations
): string {
  return pipe(
    findNestedElement('mdb:resourceLineage', 'mrl:LI_Lineage', 'mrl:statement'),
    extractLocalizedCharacterString('lineage', translations),
    map(([lineage]) => lineage)
  )(rootEl)
}

export function readSourceRecords(rootEl: XmlElement): SourceRecord[] {
  return extractSourceRecords(
    pipe(findNestedElement('mdb:resourceLineage', 'mrl:LI_Lineage'))(rootEl)
  )
}

export function readAssociatedRecords(rootEl: XmlElement): AssociatedRecord[] {
  return pipe(
    findIdentification(),
    extractAssociatedRecords(
      'mri:associatedResource',
      'mri:MD_AssociatedResource',
      pipe(findNestedElement('mri:metadataReference'), readAttribute('uuidref'))
    )
  )(rootEl)
}

function extractDateInfo(
  type: 'creation' | 'revision' | 'publication'
): ChainableFunction<XmlElement, Date> {
  return pipe(
    findChildrenElement('mdb:dateInfo', false),
    filterArray(
      (el) =>
        pipe(
          findChildElement('cit:CI_DateTypeCode'),
          readAttribute('codeListValue')
        )(el) === type
    ),
    getAtIndex(0),
    findChildElement('cit:date'),
    extractDateTime()
  )
}

export function readRecordUpdated(rootEl: XmlElement): Date {
  return extractDateInfo('revision')(rootEl)
}

export function readRecordCreated(rootEl: XmlElement): Date {
  return extractDateInfo('creation')(rootEl)
}

export function readRecordPublished(rootEl: XmlElement): Date {
  return extractDateInfo('publication')(rootEl)
}

export function readReuseType(rootEl: XmlElement): ReuseType {
  return pipe(
    findNestedElement(
      'mdb:metadataScope',
      'mdb:MD_MetadataScope',
      'mdb:resourceScope',
      'mcc:MD_ScopeCode'
    ),
    readAttribute('codeListValue'),
    map((scopeCode): ReuseType => getReuseType(scopeCode))
  )(rootEl)
}

const getMimeType = pipe(
  findParent('mrd:MD_Distribution'),
  findNestedElement(
    'mrd:distributionFormat',
    'mrd:MD_Format',
    'mrd:formatSpecificationCitation',
    'cit:CI_Citation',
    'cit:title'
  ),
  extractCharacterString(),
  map(matchMimeType)
)

export function readOnlineResources(rootEl: XmlElement): OnlineResource[] {
  let getOnlineResources: ChainableFunction<XmlElement, OnlineResource[]>
  if (readKind(rootEl) === 'dataset') {
    getOnlineResources = extractDatasetOnlineResources(getMimeType)
  } else if (readKind(rootEl) === 'service') {
    getOnlineResources = extractServiceOnlineResources()
  } else {
    getOnlineResources = extractReuseOnlineResources()
  }
  return pipe(
    findNestedElements('mrd:distributionInfo', 'mrd:MD_Distribution'),
    mapArray(getOnlineResources),
    flattenArray()
  )(rootEl)
}

export function readLocaleElement(): ChainableFunction<
  XmlElement,
  LanguageCode
> {
  return pipe(
    findChildElement('lan:LanguageCode'),
    readAttribute('codeListValue'),
    map((lang) => toLang2(lang?.toLowerCase()) ?? lang)
  )
}

export function readDefaultLanguage(rootEl: XmlElement): LanguageCode {
  return pipe(
    findChildElement('mdb:defaultLocale', false),
    readLocaleElement()
  )(rootEl)
}

export function readOtherLanguages(rootEl: XmlElement): LanguageCode[] {
  return pipe(
    findChildrenElement('mdb:otherLocale', false),
    mapArray(readLocaleElement()),
    map((languages) =>
      languages.filter((lang): lang is LanguageCode => lang !== null)
    )
  )(rootEl)
}

function extractCharacterStringOrText(): ChainableFunction<XmlElement, string> {
  return fallback(extractCharacterString(), readText())
}

function extractListedValue(): ChainableFunction<
  XmlElement,
  DatasetFeatureAttributeValue
> {
  return pipe(
    combine(
      pipe(findChildElement('gfc:code', false), extractCharacterString()),
      pipe(findChildElement('gfc:label', false), extractCharacterString()),
      pipe(findChildElement('gfc:definition', false), extractCharacterString())
    ),
    map(([code, label, description]) => ({
      value: code ?? '',
      ...(label && { label }),
      ...(description && { description }),
    }))
  )
}

function extractFeatureAttribute(): ChainableFunction<
  XmlElement,
  DatasetFeatureAttribute
> {
  return pipe(
    combine(
      pipe(
        findChildElement('gfc:memberName', false),
        extractCharacterStringOrText()
      ),
      pipe(
        findChildElement('gfc:designation', false),
        extractCharacterString()
      ),
      pipe(findChildElement('gfc:definition', false), extractCharacterString()),
      pipe(findChildElement('gfc:code', false), extractCharacterString()),
      pipe(
        findNestedElement('gfc:valueType', 'gco:TypeName', 'gco:aName'),
        extractCharacterString()
      ),
      pipe(
        findNestedElements('gfc:listedValue', 'gfc:FC_ListedValue'),
        mapArray(extractListedValue()),
        filterArray((value) => !!(value.value || value.label))
      )
    ),
    map(([name, label, description, code, type, values]) => ({
      name: name ?? '',
      ...(label && { label }),
      ...(description && { description }),
      ...(code && { code }),
      ...(type && { type }),
      ...(values.length > 0 && { values }),
    }))
  )
}

export function readFeatureTypeDescriptions(
  rootEl: XmlElement
): Array<DatasetFeatureType> {
  return pipe(
    findNestedElements(
      'mdb:contentInfo',
      'mrc:MD_FeatureCatalogue',
      'mrc:featureCatalogue',
      'gfc:FC_FeatureCatalogue',
      'gfc:featureType',
      'gfc:FC_FeatureType'
    ),
    mapArray(
      pipe(
        combine(
          pipe(
            findChildElement('gfc:typeName', false),
            extractCharacterStringOrText()
          ),
          pipe(
            findChildElement('gfc:designation', false),
            extractCharacterString()
          ),
          pipe(
            findChildElement('gfc:definition', false),
            extractCharacterString()
          ),
          pipe(
            findNestedElements(
              'gfc:carrierOfCharacteristics',
              'gfc:FC_FeatureAttribute'
            ),
            mapArray(extractFeatureAttribute())
          )
        ),
        map(([name, label, description, attributes]) => ({
          name: name ?? '',
          ...(label && { label }),
          ...(description && { description }),
          attributes,
        }))
      )
    )
  )(rootEl)
}
