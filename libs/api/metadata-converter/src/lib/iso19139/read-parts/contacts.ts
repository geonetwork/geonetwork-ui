import {
  Individual,
  Organization,
  OrganizationTranslations,
  Role,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ChainableFunction,
  combine,
  flattenArray,
  getAtIndex,
  map,
  mapArray,
  pipe,
} from '../../function-utils'
import {
  type MaybeElement,
  findChildElement,
  findChildrenElement,
  findNestedElement,
  findNestedElements,
  readAttribute,
  XmlElement,
} from '../../xml-utils'
import { fullNameToParts } from '../utils/individual-name'
import { getRoleFromRoleCode } from '../utils/role.mapper'
import {
  extractUrl,
  extractLocalizedCharacterString,
  extractCharacterString,
} from './elements'
import { findIdentification } from './identification'

// from gmd:role
export function extractRole(): ChainableFunction<MaybeElement, Role> {
  return pipe(
    findChildElement('gmd:CI_RoleCode'),
    readAttribute('codeListValue'),
    map(getRoleFromRoleCode)
  )
}

// from gmd:CI_ResponsibleParty
export function extractOrganization(): ChainableFunction<
  MaybeElement,
  Organization
> {
  const getUrl = pipe(
    findNestedElements(
      'gmd:contactInfo',
      'gmd:CI_Contact',
      'gmd:onlineResource',
      'gmd:CI_OnlineResource',
      'gmd:linkage'
    ),
    getAtIndex(0),
    extractUrl()
  )
  return pipe(
    combine(
      pipe(
        findChildElement('gmd:organisationName', false),
        extractLocalizedCharacterString<OrganizationTranslations>('name')
      ),
      getUrl
    ),
    map(([[name, translations], website]) => ({
      name: name as string,
      ...(website && { website }),
      translations,
    }))
  )
}

// from gmd:CI_ResponsibleParty
export function extractIndividual(): ChainableFunction<
  MaybeElement,
  Individual
> {
  const getRole = pipe(findChildElement('gmd:role'), extractRole())
  const getPosition = pipe(
    findChildElement('gmd:positionName'),
    extractCharacterString()
  )
  const getNameParts = pipe(
    findChildElement('gmd:individualName'),
    extractCharacterString(),
    map((fullName): Array<string | null> => {
      if (!fullName) return []
      return fullNameToParts(fullName)
    })
  )
  const getOrganization = extractOrganization()
  const getContactRoot = findNestedElement('gmd:contactInfo', 'gmd:CI_Contact')
  const getEmail = pipe(
    getContactRoot,
    findChildElement('gmd:electronicMailAddress'),
    extractCharacterString(),
    map((email) => (email === null ? 'missing@missing.com' : email))
  )
  const getAddress = pipe(
    getContactRoot,
    findNestedElement('gmd:address', 'gmd:CI_Address'),
    combine(
      pipe(
        findChildElement('gmd:deliveryPoint', false),
        extractCharacterString()
      ),
      pipe(findChildElement('gmd:city', false), extractCharacterString()),
      pipe(findChildElement('gmd:postalCode', false), extractCharacterString()),
      pipe(findChildElement('gmd:country', false), extractCharacterString())
    ),
    map((parts) => parts.filter((p) => !!p).join(', '))
  )
  const getPhone = pipe(
    getContactRoot,
    findNestedElement('gmd:phone', 'gmd:CI_Telephone', 'gmd:voice'),
    extractCharacterString()
  )
  return pipe(
    combine(
      getRole,
      getPosition,
      getNameParts,
      getOrganization,
      getEmail,
      getAddress,
      getPhone
    ),
    map(
      ([
        role,
        position,
        [firstName, lastName],
        organization,
        email,
        address,
        phone,
      ]) => ({
        email,
        role,
        organization,
        ...(position && { position }),
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
        ...(address && { address }),
        ...(phone && { phone }),
      })
    )
  )
}

export function readOwnerOrganization(rootEl: XmlElement): Organization {
  return pipe(
    findNestedElement('gmd:contact', 'gmd:CI_ResponsibleParty'),
    extractOrganization()
  )(rootEl)
}

export function readContacts(rootEl: XmlElement): Individual[] {
  return pipe(
    findChildrenElement('gmd:contact', false),
    mapArray(findChildElement('gmd:CI_ResponsibleParty', false)),
    mapArray(extractIndividual())
  )(rootEl)
}

export function readContactsForResource(rootEl: XmlElement): Individual[] {
  return pipe(
    findIdentification(),
    combine(
      findChildrenElement('gmd:contact', false),
      findChildrenElement('gmd:pointOfContact', false)
    ),
    flattenArray(),
    mapArray(findChildElement('gmd:CI_ResponsibleParty', false)),
    mapArray(extractIndividual())
  )(rootEl)
}
