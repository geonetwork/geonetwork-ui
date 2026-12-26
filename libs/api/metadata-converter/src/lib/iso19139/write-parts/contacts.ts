import {
  CatalogRecord,
  Individual,
  LanguageCode,
  RecordTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import { map, noop, pipe } from '../../function-utils'
import {
  appendChildren,
  createElement,
  createNestedElement,
  removeChildrenByName,
  writeAttribute,
  XmlElement,
} from '../../xml-utils'
import { namePartsToFull } from '../utils/individual-name'
import { writeCharacterString, writeLinkage } from './elements'
import { getRoleCode } from './codelists'
import { findOrCreateIdentification } from './identification'

function appendResponsibleParty(
  contact: Individual,
  translations: RecordTranslations | undefined,
  defaultLanguage: LanguageCode | null
) {
  const fullName = namePartsToFull(contact.firstName, contact.lastName)

  const createAddress = pipe(
    createNestedElement('gmd:address', 'gmd:CI_Address'),
    appendChildren(
      pipe(
        createElement('gmd:electronicMailAddress'),
        writeCharacterString(contact.email)
      )
    ),
    contact.address
      ? appendChildren(
          pipe(
            createElement('gmd:deliveryPoint'),
            writeCharacterString(contact.address)
          )
        )
      : noop
  )

  const createContact = pipe(
    createNestedElement('gmd:contactInfo', 'gmd:CI_Contact'),
    contact.phone
      ? appendChildren(
          pipe(
            createNestedElement('gmd:phone', 'gmd:CI_Telephone', 'gmd:voice'),
            writeCharacterString(contact.phone)
          )
        )
      : noop,
    appendChildren(createAddress),
    contact.organization?.website
      ? appendChildren(
          pipe(
            createNestedElement('gmd:onlineResource', 'gmd:CI_OnlineResource'),
            writeLinkage(contact.organization.website)
          )
        )
      : noop
  )

  return appendChildren(
    pipe(
      createElement('gmd:CI_ResponsibleParty'),
      fullName
        ? appendChildren(
            pipe(
              createElement('gmd:individualName'),
              writeCharacterString(fullName)
            )
          )
        : noop,
      contact.position
        ? appendChildren(
            pipe(
              createElement('gmd:positionName'),
              writeCharacterString(contact.position)
            )
          )
        : noop,

      contact.organization?.name
        ? appendChildren(
            pipe(
              createElement('gmd:organisationName'),
              writeCharacterString(contact.organization.name)
            )
          )
        : noop,
      appendChildren(
        createContact,
        pipe(
          createNestedElement('gmd:role', 'gmd:CI_RoleCode'),
          writeAttribute(
            'codeList',
            'http://standards.iso.org/iso/19139/resources/gmxCodelists.xml#CI_RoleCode'
          ),
          writeAttribute('codeListValue', getRoleCode(contact.role))
        )
      )
    )
  )
}

export function writeContacts(record: CatalogRecord, rootEl: XmlElement) {
  pipe(
    removeChildrenByName('gmd:contact'),
    appendChildren(
      ...record.contacts.map((contact) =>
        pipe(
          createElement('gmd:contact'),
          appendResponsibleParty(
            contact,
            record.translations,
            record.defaultLanguage
          )
        )
      )
    )
  )(rootEl)
}

export function writeContactsForResource(
  record: CatalogRecord,
  rootEl: XmlElement
) {
  pipe(
    findOrCreateIdentification(),
    removeChildrenByName('gmd:pointOfContact'),
    removeChildrenByName('gmd:contact'),
    appendChildren(
      ...record.contactsForResource.map((contact) =>
        pipe(
          createElement('gmd:pointOfContact'),
          appendResponsibleParty(
            contact,
            record.translations,
            record.defaultLanguage
          )
        )
      )
    )
  )(rootEl)
}
