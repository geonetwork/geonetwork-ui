import {
  CatalogRecord,
  CatalogRecordKeys,
  FieldTranslation,
  DatasetRecord,
  ModelTranslations,
  RecordKind,
  RecordTranslations,
  ReuseRecord,
  ServiceRecord,
  LanguageCode,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { XmlElement } from '@rgrove/parse-xml'
import { BaseConverter } from '../base.converter'
import { getFieldChangeChecker } from '../convert-utils'
import {
  createDocument,
  createElement,
  getRootElement,
  parseXmlString,
  xmlToString,
} from '../xml-utils'
import {
  readAbstract,
  readAssociatedRecords,
  readContacts,
  readContactsForResource,
  readDefaultLanguage,
  readIsoTopics,
  readKeywords,
  readKind,
  readLegalConstraints,
  readLicenses,
  readLineage,
  readSourceRecords,
  readOnlineResources,
  readOtherConstraints,
  readOtherLanguages,
  readOverviews,
  readOwnerOrganization,
  readRecordUpdated,
  readResourceCreated,
  readResourceIdentifier,
  readResourcePublished,
  readResourceUpdated,
  readReuseType,
  readSecurityConstraints,
  readSpatialExtents,
  readSpatialRepresentation,
  readStatus,
  readTemporalExtents,
  readTitle,
  readUniqueIdentifier,
  readUpdateFrequency,
} from './read-parts'
import {
  writeAbstract,
  writeAssociatedRecords,
  writeContacts,
  writeContactsForResource,
  writeDefaultLanguage,
  writeGraphicOverviews,
  writeKeywords,
  writeKind,
  writeLanguages,
  writeLegalConstraints,
  writeLicenses,
  writeLineage,
  writeSourceRecords,
  writeOnlineResources,
  writeOtherConstraints,
  writeRecordUpdated,
  writeResourceCreated,
  writeResourceIdentifier,
  writeResourcePublished,
  writeResourceUpdated,
  writeReuseType,
  writeSecurityConstraints,
  writeSpatialExtents,
  writeSpatialRepresentation,
  writeStatus,
  writeTemporalExtents,
  writeTitle,
  writeTopics,
  writeUniqueIdentifier,
  writeUpdateFrequency,
} from './write-parts'

const COMMON_FIELDS: CatalogRecordKeys[] = [
  'uniqueIdentifier',
  'reuseType',
  'kind',
  'defaultLanguage',
  'contacts',
  'ownerOrganization',
  'recordUpdated',
  'recordCreated',
  'recordPublished',
  'title',
  'abstract',
  'resourceCreated',
  'resourcePublished',
  'resourceUpdated',
  'contactsForResource',
  'keywords',
  'topics',
  'legalConstraints',
  'securityConstraints',
  'licenses',
  'otherConstraints',
  'onlineResources',
  'resourceIdentifiers',
]
const DATASET_FIELDS: CatalogRecordKeys[] = [
  'status',
  'featureTypeDescriptions',
]
const DATASET_AND_REUSE_FIELDS: CatalogRecordKeys[] = [
  'updateFrequency',
  'spatialRepresentation',
  'overviews',
  'temporalExtents',
  'spatialExtents',
  'lineage',
  'sourceRecords',
  'associatedRecords',
]
const FIELDS_WITH_TRANSLATIONS: CatalogRecordKeys[] = [
  'title',
  'abstract',
  'lineage',
]

function getFieldsToWrite(kind: CatalogRecord['kind']): CatalogRecordKeys[] {
  return [
    ...COMMON_FIELDS,
    ...(kind === 'dataset' ? DATASET_FIELDS : []),
    ...(kind === 'dataset' || kind === 'reuse' ? DATASET_AND_REUSE_FIELDS : []),
    'otherLanguages',
  ]
}

/**
 * Writes one field of a record. A writer can be specific to one kind of record, as it is only called for the kinds
 * which have this field: a type taken from a method allows it.
 */
export type FieldWriter = {
  write(record: CatalogRecord, rootEl: XmlElement): void
}['write']

export class Iso19139Converter extends BaseConverter<string> {
  protected readers: Record<
    CatalogRecordKeys,
    (rootEl: XmlElement, translations: RecordTranslations) => unknown
  > = {
    uniqueIdentifier: readUniqueIdentifier,
    kind: readKind,
    ownerOrganization: readOwnerOrganization,
    recordUpdated: readRecordUpdated,
    recordCreated: () => undefined, // not supported in ISO19139
    recordPublished: () => undefined, // not supported in ISO19139
    resourceIdentifiers: readResourceIdentifier,
    resourceUpdated: readResourceUpdated,
    resourceCreated: readResourceCreated,
    resourcePublished: readResourcePublished,
    reuseType: readReuseType,
    title: readTitle,
    abstract: readAbstract,
    contacts: readContacts,
    contactsForResource: readContactsForResource,
    keywords: readKeywords,
    topics: readIsoTopics,
    licenses: readLicenses,
    legalConstraints: readLegalConstraints,
    securityConstraints: readSecurityConstraints,
    otherConstraints: readOtherConstraints,
    status: readStatus,
    updateFrequency: readUpdateFrequency,
    spatialRepresentation: readSpatialRepresentation,
    overviews: readOverviews,
    lineage: readLineage,
    sourceRecords: readSourceRecords,
    associatedRecords: readAssociatedRecords,
    featureTypeDescriptions: () => undefined,
    onlineResources: readOnlineResources,
    temporalExtents: readTemporalExtents,
    spatialExtents: readSpatialExtents,
    otherLanguages: readOtherLanguages,
    defaultLanguage: readDefaultLanguage,
    // TODO
    extras: () => undefined,
    landingPage: () => undefined,
    translations: () => undefined,
  }

  protected writers: Record<CatalogRecordKeys, FieldWriter> = {
    uniqueIdentifier: writeUniqueIdentifier,
    kind: writeKind,
    ownerOrganization: () => undefined, // fixme: find a way to store this value properly
    recordUpdated: writeRecordUpdated,
    recordCreated: () => undefined, // not supported in ISO19139
    recordPublished: () => undefined, // not supported in ISO19139
    resourceIdentifiers: writeResourceIdentifier,
    resourceUpdated: writeResourceUpdated,
    resourceCreated: writeResourceCreated,
    resourcePublished: writeResourcePublished,
    reuseType: writeReuseType,
    title: writeTitle,
    abstract: writeAbstract,
    contacts: writeContacts,
    contactsForResource: writeContactsForResource,
    keywords: writeKeywords,
    topics: writeTopics,
    licenses: writeLicenses,
    legalConstraints: writeLegalConstraints,
    securityConstraints: writeSecurityConstraints,
    otherConstraints: writeOtherConstraints,
    status: writeStatus,
    updateFrequency: writeUpdateFrequency,
    spatialRepresentation: writeSpatialRepresentation,
    overviews: writeGraphicOverviews,
    lineage: writeLineage,
    sourceRecords: writeSourceRecords,
    associatedRecords: writeAssociatedRecords,
    featureTypeDescriptions: () => undefined,
    onlineResources: writeOnlineResources,
    temporalExtents: writeTemporalExtents,
    spatialExtents: writeSpatialExtents,
    otherLanguages: writeLanguages,
    defaultLanguage: writeDefaultLanguage,
    // TODO
    extras: () => undefined,
    landingPage: () => undefined,
    translations: () => undefined, // NB. translations are handled in properties
  }

  protected beforeDocumentCreation(rootElement: XmlElement) {
    // to override
  }

  protected afterRecordRead(record: CatalogRecord): CatalogRecord {
    const defaultLanguage = record.defaultLanguage as LanguageCode
    function fixLanguages(target: { translations?: ModelTranslations }) {
      if (!('translations' in target)) return
      const translations = target.translations as Record<
        string,
        FieldTranslation
      >
      for (const fieldName in translations) {
        const fieldTranslations = translations[fieldName] ?? {}
        // remove redundant translations
        if (defaultLanguage in fieldTranslations) {
          delete fieldTranslations[defaultLanguage]
        }
        // remove translated values if they have no translations
        if (Object.keys(fieldTranslations).length === 0) {
          delete translations[fieldName]
          continue
        }
        // add languages that have translations to the root language list
        for (const lang in fieldTranslations) {
          if (!record.otherLanguages.includes(lang)) {
            record.otherLanguages.push(lang)
          }
        }
      }
    }

    fixLanguages(record)
    record.keywords.map(fixLanguages)
    record.onlineResources.map(fixLanguages)
    record.licenses.map(fixLanguages)
    record.legalConstraints.map(fixLanguages)
    record.securityConstraints.map(fixLanguages)
    record.otherConstraints.map(fixLanguages)
    record.contacts.map((c) => fixLanguages(c.organization as Organization))
    record.contactsForResource.map((c) =>
      fixLanguages(c.organization as Organization)
    )
    fixLanguages(record.ownerOrganization as Organization)
    if (record.kind === 'dataset' || record.kind === 'reuse') {
      record.spatialExtents.map(fixLanguages)
    }

    // remove default language from otherLanguages list
    if (record.otherLanguages.includes(defaultLanguage)) {
      record.otherLanguages = record.otherLanguages.filter(
        (lang) => lang !== defaultLanguage
      )
    }

    return record
  }

  readBaseRecord(rootEl: XmlElement, tr: RecordTranslations): CatalogRecord {
    const uniqueIdentifier = this.readers['uniqueIdentifier'](rootEl, tr)
    const kind = this.readers['kind'](rootEl, tr)
    const ownerOrganization = this.readers['ownerOrganization'](rootEl, tr)
    const title = this.readers['title'](rootEl, tr)
    const abstract = this.readers['abstract'](rootEl, tr)
    const contacts = this.readers['contacts'](rootEl, tr)
    const contactsForResource = this.readers['contactsForResource'](rootEl, tr)
    const recordUpdated = this.readers['recordUpdated'](rootEl, tr)
    const recordCreated = this.readers['recordCreated'](rootEl, tr)
    const recordPublished = this.readers['recordPublished'](rootEl, tr)
    const resourceCreated = this.readers['resourceCreated'](rootEl, tr)
    const resourceUpdated = this.readers['resourceUpdated'](rootEl, tr)
    const resourcePublished = this.readers['resourcePublished'](rootEl, tr)
    const keywords = this.readers['keywords'](rootEl, tr)
    const topics = this.readers['topics'](rootEl, tr)
    const legalConstraints = this.readers['legalConstraints'](rootEl, tr)
    const otherConstraints = this.readers['otherConstraints'](rootEl, tr)
    const securityConstraints = this.readers['securityConstraints'](rootEl, tr)
    const licenses = this.readers['licenses'](rootEl, tr)
    const overviews = this.readers['overviews'](rootEl, tr)
    const landingPage = this.readers['landingPage'](rootEl, tr)
    const onlineResources = this.readers['onlineResources'](rootEl, tr)
    const otherLanguages = this.readers['otherLanguages'](rootEl, tr)
    const defaultLanguage = this.readers['defaultLanguage'](rootEl, tr)
    const resourceIdentifiers = this.readers['resourceIdentifiers'](
      rootEl,
      tr
    ) as Array<{
      code: string
      codeSpace?: string
      url?: string
    }>
    const spatialExtents = this.readers['spatialExtents'](rootEl, tr)

    return {
      uniqueIdentifier,
      ...(resourceIdentifiers?.length > 0 && { resourceIdentifiers }),
      kind,
      otherLanguages,
      defaultLanguage,
      ...(!!recordCreated && { recordCreated }),
      ...(!!recordPublished && { recordPublished }),
      recordUpdated,
      ...(!!resourceCreated && { resourceCreated }),
      ...(!!resourceUpdated && { resourceUpdated }),
      ...(!!resourcePublished && { resourcePublished }),
      title,
      abstract,
      ownerOrganization,
      contacts,
      contactsForResource,
      keywords,
      topics,
      licenses,
      legalConstraints,
      securityConstraints,
      otherConstraints,
      overviews,
      spatialExtents,
      onlineResources,
      translations: tr,
      ...(!!landingPage && { landingPage }),
    } as CatalogRecord
  }

  async readRecord(document: string): Promise<CatalogRecord> {
    const doc = parseXmlString(document)
    const rootEl = getRootElement(doc)
    const tr: RecordTranslations = {}
    const kind = this.readers['kind'](rootEl, tr) as RecordKind

    if (kind === 'dataset') {
      const status = this.readers['status'](rootEl, tr)
      const spatialRepresentation = this.readers['spatialRepresentation'](
        rootEl,
        tr
      )
      const temporalExtents = this.readers['temporalExtents'](rootEl, tr)
      const lineage = this.readers['lineage'](rootEl, tr)
      const sourceRecords = this.readers['sourceRecords'](rootEl, tr)
      const associatedRecords = this.readers['associatedRecords'](rootEl, tr)
      const updateFrequency = this.readers['updateFrequency'](rootEl, tr)
      const featureTypeDescriptions = this.readers['featureTypeDescriptions'](
        rootEl,
        tr
      ) as DatasetRecord['featureTypeDescriptions']

      return this.afterRecordRead({
        ...this.readBaseRecord(rootEl, tr),
        kind,
        status,
        lineage,
        ...(!!sourceRecords && { sourceRecords }),
        associatedRecords,
        ...(!!spatialRepresentation && { spatialRepresentation }),
        temporalExtents,
        updateFrequency,
        ...(featureTypeDescriptions?.length && { featureTypeDescriptions }),
        translations: tr,
      } as DatasetRecord)
    } else if (kind === 'reuse') {
      const lineage = this.readers['lineage'](rootEl, tr)
      const sourceRecords = this.readers['sourceRecords'](rootEl, tr)
      const associatedRecords = this.readers['associatedRecords'](rootEl, tr)
      const temporalExtents = this.readers['temporalExtents'](rootEl, tr)
      const reuseType = this.readers['reuseType'](rootEl, tr)

      return this.afterRecordRead({
        ...this.readBaseRecord(rootEl, tr),
        kind,
        lineage,
        ...(!!sourceRecords && { sourceRecords }),
        associatedRecords,
        temporalExtents,
        reuseType,
      } as ReuseRecord)
    } else {
      return this.afterRecordRead({
        ...this.readBaseRecord(rootEl, tr),
        kind,
      } as ServiceRecord)
    }
  }

  async writeRecord(
    record: CatalogRecord,
    reference?: string
  ): Promise<string> {
    let rootEl: XmlElement
    let fieldChanged: (name: CatalogRecordKeys) => boolean
    if (reference) {
      const originalDoc = parseXmlString(reference)
      const originalRecord = await this.readRecord(reference)
      rootEl = getRootElement(originalDoc)

      fieldChanged = getFieldChangeChecker(record, originalRecord)
    } else {
      rootEl = createElement('gmd:MD_Metadata')()
      fieldChanged = () => true
    }

    getFieldsToWrite(record.kind)
      .filter(
        (name) =>
          fieldChanged(name) ||
          (FIELDS_WITH_TRANSLATIONS.includes(name) &&
            fieldChanged('translations'))
      )
      .forEach((name) => this.writers[name](record, rootEl))

    this.beforeDocumentCreation(rootEl)

    const newDocument = createDocument(rootEl)
    return xmlToString(newDocument)
  }
}
