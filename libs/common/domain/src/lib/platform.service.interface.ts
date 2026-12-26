import type { Observable } from 'rxjs'
import type { UserModel } from './model/user/user.model'
import type { GroupModel } from './model/user/group.model'
import type { Organization } from './model/record/organization.model'
import { CatalogRecord, Keyword, UserFeedback } from './model/record'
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
  abstract getMe(): Observable<UserModel | null>
  abstract isAnonymous(): Observable<boolean>
  abstract isAdministrator(): Observable<boolean>
  abstract getUsers(): Observable<UserModel[]>
  abstract getUserPermissionsByGroup(): Observable<GroupModel[]>
  abstract getUsersByOrganization(
    organisation: Organization
  ): Observable<UserModel[]>
  abstract getOrganizations(): Observable<Organization[]>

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
