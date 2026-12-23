import type { Observable } from 'rxjs'
import type { UserModel } from './model/user/user.model'
import type { GroupModel } from './model/user/group.model'
import {
  CatalogRecord,
  ContactPreview,
  Individual,
  Keyword,
  UserFeedback,
} from './model/record'
import { KeywordType } from './model/thesaurus'
import { DatavizConfigModel } from './model/dataviz/dataviz-configuration.model'

export interface RecordAttachment {
  url: URL
  fileName: string
}
export type UploadEvent =
  | {
      type: 'progress'
      progress: number // in percent
    }
  | {
      type: 'success'
      attachment: RecordAttachment
      sizeBytes: number
    }

export abstract class PlatformServiceInterface {
  abstract getType(): string
  abstract getApiVersion(): Observable<string>

  abstract supportsAuthentication(): boolean
  abstract getMe(): Observable<UserModel>
  abstract isAnonymous(): Observable<boolean>
  abstract isAdministrator(): Observable<boolean>
  abstract getUsers(): Observable<UserModel[]>
  abstract getUserPermissionsByGroup(): Observable<GroupModel[]>

  abstract translateKey(key: string): Observable<string>

  abstract searchKeywords(
    query: string,
    keywordTypes: KeywordType[]
  ): Observable<Keyword[]>
  abstract getKeywordsByUri(uri: string): Observable<Keyword[]>
  abstract searchKeywordsInThesaurus(
    query: string,
    thesaurusId: string
  ): Observable<Keyword[]>

  abstract searchContacts(query: string): Observable<ContactPreview[]>
  abstract getContact(id: string): Observable<Individual>
  abstract supportsLinkedContacts(): Observable<boolean>
  // A link to a GeoNetwork directory entry without parameters (`.../registries/entries/<id>`) is completed by the
  // record converters with the role, languages and schema of the record.
  abstract generateLinkToContact(contactId: string): string

  abstract getFeedbacksAllowed(): Observable<boolean>
  abstract getUserFeedbacks(recordUuid: string): Observable<UserFeedback[]>
  abstract postUserFeedbacks(recordUuid: UserFeedback): Observable<void>

  abstract getRecordAttachments(
    recordUuid: string
  ): Observable<RecordAttachment[]>
  abstract cleanRecordAttachments(recordUuid: CatalogRecord): Observable<void>
  abstract attachFileToRecord(
    recordUuid: string,
    file: File,
    removeDuplicate?: boolean
  ): Observable<UploadEvent>
  abstract getFileContent(url: URL): Observable<any>
}
