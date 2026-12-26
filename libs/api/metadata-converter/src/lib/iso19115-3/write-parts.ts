export {
  writeUniqueIdentifier,
  writeKind,
  writeReuseType,
  writeKeywords,
  writeLandingPage,
  writeStatus,
  writeSpatialRepresentation,
  writeDefaultLanguage,
  writeOtherLanguages,
} from './write-parts/identification'
export {
  writeRecordUpdated,
  writeRecordCreated,
  writeRecordPublished,
  writeResourceUpdated,
  writeResourceCreated,
  writeResourcePublished,
} from './write-parts/dates'
export {
  appendResponsibleParty,
  writeContacts,
  writeContactsForResource,
} from './write-parts/contacts'
export {
  writeLineage,
  writeSourceRecords,
  writeAssociatedRecords,
} from './write-parts/relations'
export { writeOnlineResources } from './write-parts/distributions'
export { writeFeatureTypeDescriptions } from './write-parts/feature-types'
