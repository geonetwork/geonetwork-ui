import { inject, Injectable, InjectionToken } from '@angular/core'
import {
  CatalogRecord,
  Keyword,
  Organization,
  UserFeedback,
} from '@geonetwork-ui/common/domain/model/record'
import { KeywordType } from '@geonetwork-ui/common/domain/model/thesaurus'
import { UserModel } from '@geonetwork-ui/common/domain/model/user/user.model'
import { GroupModel } from '@geonetwork-ui/common/domain/model/user/group.model'
import {
  PlatformServiceInterface,
  UploadEvent,
} from '@geonetwork-ui/common/domain/platform.service.interface'
import {
  GroupsApiService,
  MeApiService,
  ToolsApiService,
  UserfeedbackApiService,
  UsersApiService,
} from '@geonetwork-ui/data-access/gn4'
import { combineLatest, Observable, of, switchMap } from 'rxjs'
import { catchError, map, shareReplay, tap } from 'rxjs/operators'
import { gt, ltr } from 'semver'
import { Gn4SettingsService } from '../settings/gn4-settings.service'
import { Gn4PlatformMapper } from './gn4-platform.mapper'
import { decodeBase64, Gn4RecordAttachments } from './gn4-record-attachments'
import { Gn4Thesauri } from './gn4-thesauri'

const minApiVersion = '4.2.2'

export const DISABLE_AUTH = new InjectionToken<boolean>('gnDisableAuth', {
  factory: () => false,
})

@Injectable()
export class Gn4PlatformService implements PlatformServiceInterface {
  private meApi = inject(MeApiService)
  private usersApi = inject(UsersApiService)
  private groupsApi = inject(GroupsApiService)
  private mapper = inject(Gn4PlatformMapper)
  private toolsApiService = inject(ToolsApiService)
  private userfeedbackApiService = inject(UserfeedbackApiService)
  private settingsService = inject(Gn4SettingsService)
  private disableAuth = inject(DISABLE_AUTH, { optional: true })

  private readonly type = 'GeoNetwork'
  private readonly users$: Observable<UserModel[]>
  private readonly isUserAnonymous$: Observable<boolean>
  private readonly gnParseVersion = '4.2.5'

  private keyTranslations$ = this.toolsApiService
    .getTranslationsPackage1('gnui')
    .pipe(
      catchError(() => {
        console.warn('Error while loading gnui language package')
        return of({})
      }),
      shareReplay(1)
    )

  private me$ = this.disableAuth
    ? of(null)
    : of(true).pipe(
        switchMap(() => this.meApi.getMe()),
        switchMap((apiUser) => this.mapper.userFromMeApi(apiUser)),
        shareReplay({ bufferSize: 1, refCount: true })
      )
  private isAdmin$ = this.disableAuth
    ? of(false)
    : of(true).pipe(
        switchMap(() => this.meApi.getMe()),
        map((apiUser) => !!apiUser?.admin),
        shareReplay({ bufferSize: 1, refCount: true })
      )

  private readonly thesauri = new Gn4Thesauri()
  private readonly attachments = new Gn4RecordAttachments()

  constructor() {
    this.isUserAnonymous$ = this.me$.pipe(
      map((user) => !user || !('id' in user))
    )

    this.users$ = this.usersApi.getUsers().pipe(
      map((users) =>
        users.map((user) => this.mapper.userFromApi(user) as UserModel)
      ),
      shareReplay()
    )
  }

  getFeedbacksAllowed(): Observable<boolean> {
    return this.settingsService.allowFeedbacks$
  }

  getAllowEditHarvestedMd(): Observable<boolean> {
    return this.settingsService.allowEditHarvested$
  }

  getType(): string {
    return this.type
  }

  getApiVersion(): Observable<string> {
    return this.settingsService.apiVersion$.pipe(
      tap((version) => {
        if (ltr(version, minApiVersion)) {
          throw new Error(
            `Gn4 API version is not compatible.\nMinimum: ${minApiVersion}\nYour version: ${version}`
          )
        }
      })
    )
  }

  getMe(): Observable<UserModel | null> {
    return this.me$
  }

  isAnonymous(): Observable<boolean> {
    return this.isUserAnonymous$
  }

  isAdministrator(): Observable<boolean> {
    return this.isAdmin$
  }

  getOrganizations(): Observable<Organization[]> {
    return undefined as unknown as Observable<Organization[]>
  }

  getUsersByOrganization(organisation: Organization): Observable<UserModel[]> {
    return undefined as unknown as Observable<UserModel[]>
  }

  getUsers(): Observable<UserModel[]> {
    return this.users$
  }

  getUserPermissionsByGroup(): Observable<GroupModel[]> {
    if (this.disableAuth) return of([])
    return combineLatest([this.meApi.getMe(), this.groupsApi.getGroups()]).pipe(
      map(([meResponse, groups]) => {
        if (!meResponse) return []
        if (meResponse.admin) {
          return groups.map((group) => ({
            groupId: group.id as number,
            groupName: group.name as string,
            isMember: true,
            canEdit: true,
            canApprove: true,
            canAdministrate: true,
          }))
        }
        const reviewerIds = meResponse.groupsWithReviewer ?? []
        const editorIds = meResponse.groupsWithEditor ?? []
        const memberIds = meResponse.groupsWithRegisteredUser ?? []
        const adminIds = meResponse.groupsWithUserAdmin ?? []

        return groups.map((group) => {
          const groupId = group.id as number
          return {
            groupId,
            groupName: group.name as string,
            isMember: memberIds.includes(groupId),
            canEdit: editorIds.includes(groupId),
            canApprove: reviewerIds.includes(groupId),
            canAdministrate: adminIds.includes(groupId),
          }
        })
      })
    )
  }

  translateKey(key: string): Observable<string> {
    // if the key is a URI, use the registries API to look for the translation
    if (key.match(/^https?:\/\//)) {
      // the thesaurus URI is inferred by removing a part of the keyword URI
      // this is not exact science but it's OK, we'll still end up loading a bunch of keywords at once anyway
      const thesaurusUri = key.replace(/\/([^/]+)$/, '/')
      return this.getKeywordsByUri(thesaurusUri).pipe(
        map((thesaurus) => {
          for (const item of thesaurus) {
            if (item.key === key) return item.label
          }
          return key
        })
      )
    }
    return this.keyTranslations$.pipe(
      map((translations: Record<string, string>) => translations[key])
    )
  }

  searchKeywords(
    query: string,
    keywordTypes: KeywordType[]
  ): Observable<Keyword[]> {
    return this.thesauri.searchKeywords(query, keywordTypes)
  }

  getKeywordsByUri(uri: string): Observable<Keyword[]> {
    return this.thesauri.getKeywordsByUri(uri)
  }

  searchKeywordsInThesaurus(query: string, thesaurusId: string) {
    return this.thesauri.searchKeywordsInThesaurus(query, thesaurusId)
  }

  getUserFeedbacks(uuid: string): Observable<UserFeedback[]> {
    return this.userfeedbackApiService.getUserComments(uuid).pipe(
      map((userFeedbacks) =>
        userFeedbacks.map(this.mapper.userFeedbacksFromApi)
      ),
      catchError((error) => {
        console.error('Error fetching user feedbacks:', error)
        return of(undefined as unknown as UserFeedback[])
      })
    )
  }

  postUserFeedbacks(userFeedback: UserFeedback): Observable<void> {
    const mappedUserFeedBack = this.mapper.userFeedbacksToApi(userFeedback)
    return this.userfeedbackApiService.newUserFeedback(mappedUserFeedBack).pipe(
      map((): void => undefined),
      catchError((error) => {
        console.error('Error posting user feedback:', error)
        return of(undefined)
      })
    )
  }

  getRecordAttachments(recordUuid: string) {
    return this.attachments.getAll(recordUuid)
  }

  cleanRecordAttachments(record: CatalogRecord): Observable<void> {
    return this.attachments.deleteUnused(record)
  }

  getFileContent(url: URL | string): Observable<any> {
    return combineLatest([
      this.attachments.getContent(url),
      this.getApiVersion(),
    ]).pipe(
      map(([text, version]) => {
        const parsed = JSON.parse(text)

        if (gt(version, this.gnParseVersion)) {
          return parsed
        }

        const decoded = this.decodeBase64(parsed)
        return JSON.parse(decoded)
      })
    )
  }

  decodeBase64(base64: string) {
    return decodeBase64(base64)
  }

  attachFileToRecord(
    recordUuid: string,
    file: File,
    removeDuplicate = false
  ): Observable<UploadEvent> {
    return this.attachments.add(recordUuid, file, removeDuplicate)
  }

  supportsAuthentication() {
    return !this.disableAuth
  }
}
