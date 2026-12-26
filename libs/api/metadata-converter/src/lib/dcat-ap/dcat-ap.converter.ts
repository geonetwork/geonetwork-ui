import {
  CatalogRecord,
  CatalogRecordKeys,
  LanguageCode,
  RecordKind,
  RecordTranslations,
} from '@geonetwork-ui/common/domain/model/record'
import { BaseConverter, MetadataMapperContext } from '../base.converter'
import { getFieldChangeChecker } from '../convert-utils'
import {
  readAbstract,
  readContacts,
  readContactsForResource,
  readDefaultLanguage,
  readKeywords,
  readLandingPage,
  readLicenses,
  readOnlineResources,
  readOwnerOrganization,
  readRecordCreated,
  readRecordUpdated,
  readResourceCreated,
  readResourceUpdated,
  readSpatialExtents,
  readTitle,
  readTopics,
  readUniqueIdentifier,
} from './read-parts'
import { writeAbstract, writeTitle, writeUniqueIdentifier } from './write-parts'
import { graph, NamedNode, Statement, Store, sym } from 'rdflib'
import { DCAT, RDF } from './namespaces'
import { BASE_URI } from './utils/uri'
import type { ContentType } from 'rdflib/lib/types'
import { loadGraph } from './utils/graph-utils'
import { exportGraphToXml } from './utils/serialize-to-xml'

const COMMON_FIELDS_TO_READ: CatalogRecordKeys[] = [
  'uniqueIdentifier',
  'ownerOrganization',
  'title',
  'abstract',
  'contacts',
  'contactsForResource',
  'recordUpdated',
  'recordCreated',
  'recordPublished',
  'resourceCreated',
  'resourceUpdated',
  'resourcePublished',
  'keywords',
  'topics',
  'legalConstraints',
  'otherConstraints',
  'securityConstraints',
  'licenses',
  'overviews',
  'landingPage',
  'otherLanguages',
]
const DATASET_FIELDS_TO_READ: CatalogRecordKeys[] = [
  'status',
  'spatialRepresentation',
  'spatialExtents',
  'temporalExtents',
  'lineage',
  'sourceRecords',
  'associatedRecords',
  'onlineResources',
  'updateFrequency',
]
const FIELDS_OMITTED_IF_EMPTY = new Set<CatalogRecordKeys>([
  'recordCreated',
  'recordPublished',
  'resourceCreated',
  'resourceUpdated',
  'resourcePublished',
  'spatialRepresentation',
  'landingPage',
])

const COMMON_FIELDS_TO_WRITE: CatalogRecordKeys[] = [
  'uniqueIdentifier',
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
]
const DATASET_AND_REUSE_FIELDS_TO_WRITE: CatalogRecordKeys[] = [
  'updateFrequency',
  'spatialRepresentation',
  'overviews',
  'temporalExtents',
  'lineage',
]

function getFieldsToRead(kind: RecordKind): CatalogRecordKeys[] {
  return [
    ...COMMON_FIELDS_TO_READ,
    ...(kind === 'dataset'
      ? DATASET_FIELDS_TO_READ
      : (['onlineResources'] as const)),
  ]
}

function getFieldsToWrite(kind: RecordKind): CatalogRecordKeys[] {
  return [
    ...COMMON_FIELDS_TO_WRITE,
    ...(kind === 'dataset' ? (['status'] as const) : []),
    ...(kind === 'dataset' || kind === 'reuse'
      ? DATASET_AND_REUSE_FIELDS_TO_WRITE
      : []),
    'otherLanguages',
  ]
}

export class DcatApConverter extends BaseConverter<string> {
  protected readers: Record<
    CatalogRecordKeys,
    (
      dataStore: Store,
      catalogRecord: NamedNode,
      translations: RecordTranslations,
      defaultLanguage: LanguageCode | null
    ) => unknown
  > = {
    uniqueIdentifier: readUniqueIdentifier,
    title: readTitle,
    abstract: readAbstract,
    contacts: readContacts,
    contactsForResource: readContactsForResource,
    landingPage: readLandingPage,
    onlineResources: readOnlineResources,
    spatialExtents: readSpatialExtents,
    keywords: readKeywords,
    topics: readTopics,
    resourceIdentifiers: () => undefined,
    recordUpdated: readRecordUpdated,
    recordCreated: readRecordCreated,
    resourceUpdated: readResourceUpdated,
    resourceCreated: readResourceCreated,
    ownerOrganization: readOwnerOrganization,
    licenses: readLicenses,
    defaultLanguage: readDefaultLanguage,
    otherLanguages: () => [], // languages will be inferred from found translations
    // TODO
    kind: () => 'dataset',
    recordPublished: () => undefined,
    resourcePublished: () => undefined,
    reuseType: () => undefined,
    legalConstraints: () => [],
    securityConstraints: () => [],
    otherConstraints: () => [],
    status: () => 'completed',
    updateFrequency: () => 'unknown',
    overviews: () => [],
    lineage: () => '',
    sourceRecords: () => [],
    associatedRecords: () => [],
    featureTypeDescriptions: () => undefined,
    temporalExtents: () => [],
    spatialRepresentation: () => undefined,
    extras: () => undefined,
    translations: () => undefined,
  }

  protected writers: Record<
    CatalogRecordKeys,
    (record: CatalogRecord, dataStore: Store, catalogRecord: NamedNode) => void
  > = {
    uniqueIdentifier: writeUniqueIdentifier,
    title: writeTitle,
    abstract: writeAbstract,
    // TODO
    kind: () => undefined,
    ownerOrganization: () => undefined,
    recordUpdated: () => undefined,
    recordCreated: () => undefined,
    recordPublished: () => undefined,
    resourceIdentifiers: () => undefined,
    resourceUpdated: () => undefined,
    resourceCreated: () => undefined,
    resourcePublished: () => undefined,
    reuseType: () => undefined,
    contacts: () => undefined,
    contactsForResource: () => undefined,
    keywords: () => undefined,
    topics: () => undefined,
    licenses: () => undefined,
    legalConstraints: () => undefined,
    securityConstraints: () => undefined,
    otherConstraints: () => undefined,
    status: () => undefined,
    updateFrequency: () => undefined,
    spatialRepresentation: () => undefined,
    overviews: () => undefined,
    lineage: () => undefined,
    sourceRecords: () => [],
    associatedRecords: () => [],
    featureTypeDescriptions: () => undefined,
    onlineResources: () => undefined,
    temporalExtents: () => undefined,
    spatialExtents: () => undefined,
    extras: () => undefined,
    landingPage: () => undefined,
    defaultLanguage: () => undefined,
    otherLanguages: () => undefined,
    translations: () => undefined,
  }

  constructor(
    private contentType: ContentType = 'application/rdf+xml',
    ctx: MetadataMapperContext = new MetadataMapperContext()
  ) {
    super(ctx)
  }

  async readRecord(document: string): Promise<CatalogRecord> {
    const dataStore = graph()
    await loadGraph(dataStore, document, this.contentType)

    const catalogRecord = dataStore.the(
      null,
      null,
      DCAT('CatalogRecord')
    ) as NamedNode

    const tr: RecordTranslations = {}
    let defaultLanguage: LanguageCode | null = null
    const read = (field: CatalogRecordKeys) =>
      this.readers[field](dataStore, catalogRecord, tr, defaultLanguage)

    // we need the default language first for the other fields
    defaultLanguage = read('defaultLanguage') as LanguageCode
    const kind = read('kind') as RecordKind

    const fields = getFieldsToRead(kind)
      .map((field) => [field, read(field)] as const)
      .filter(([field, value]) => value || !FIELDS_OMITTED_IF_EMPTY.has(field))

    return {
      kind,
      defaultLanguage,
      ...Object.fromEntries(fields),
      translations: tr,
    } as CatalogRecord
  }

  async writeRecord(
    record: CatalogRecord,
    reference?: string
  ): Promise<string> {
    const dataStore = graph()
    let fieldChanged = (_name: CatalogRecordKeys) => true
    if (reference) {
      const originalRecord = await this.readRecord(reference)
      await loadGraph(
        dataStore,
        reference,
        this.contentType,
        DCAT('CatalogRecord').value
      )
      fieldChanged = getFieldChangeChecker(record, originalRecord)
    }

    let recordNode = dataStore.the(
      null,
      RDF('type'),
      DCAT('CatalogRecord')
    ) as NamedNode
    if (!recordNode) {
      const statement = dataStore.add(
        sym(`${BASE_URI}record/${record.uniqueIdentifier}`),
        RDF('type'),
        DCAT('CatalogRecord')
      ) as Statement
      recordNode = statement.subject as NamedNode
    }

    getFieldsToWrite(record.kind)
      .filter(fieldChanged)
      .forEach((field) => this.writers[field](record, dataStore, recordNode))

    if (this.contentType.includes('xml')) {
      return exportGraphToXml(dataStore)
    }

    return dataStore.serialize(undefined, this.contentType, null, {}) as string
  }
}
