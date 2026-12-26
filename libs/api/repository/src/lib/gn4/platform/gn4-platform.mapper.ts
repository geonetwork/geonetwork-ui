import {
  MeResponseApiModel,
  UserApiModel,
  UserFeedbackDTOApiModel,
} from '@geonetwork-ui/data-access/gn4'
import { UserModel } from '@geonetwork-ui/common/domain/model/user/user.model'
import { Injectable, inject } from '@angular/core'
import { AvatarServiceInterface } from '../auth'
import { map } from 'rxjs/operators'
import { Observable, of } from 'rxjs'
import {
  Keyword,
  UserFeedback,
  UserFeedbackViewModel,
} from '@geonetwork-ui/common/domain/model/record'
import {
  KeywordApiResponse,
  ThesaurusApiResponse,
} from '@geonetwork-ui/api/metadata-converter'
import { KeywordType } from '@geonetwork-ui/common/domain/model/thesaurus'

@Injectable()
export class Gn4PlatformMapper {
  private avatarService = inject(AvatarServiceInterface)

  userFromMeApi(apiUser: MeResponseApiModel): Observable<UserModel | null> {
    if (!apiUser) return of(null)
    const {
      hash,
      groupsWithRegisteredUser,
      groupsWithEditor,
      groupsWithReviewer,
      groupsWithUserAdmin,
      admin,
      ...user
    } = apiUser

    return this.avatarService
      .getProfileIcon(hash)
      .pipe(map((profileIcon) => ({ ...user, profileIcon }) as UserModel))
  }

  userFromApi(apiUser: UserApiModel | null): UserModel | null {
    if (!apiUser) return null
    const {
      addresses,
      emailAddresses,
      enabled,
      id,
      kind,
      lastLoginDate,
      security,
      primaryAddress,
      authorities,
      accountNonExpired,
      accountNonLocked,
      credentialsNonExpired,
      ...user
    } = apiUser

    return {
      ...user,
      id: id!.toString(),
      email: (emailAddresses as unknown as string[])?.[0] || '',
    } as UserModel
  }

  keywordsFromApi(
    keywords: KeywordApiResponse[],
    thesaurus: ThesaurusApiResponse[],
    lang3?: string
  ): Keyword[] {
    return keywords.map((keyword): Keyword => {
      let key = keyword.uri as string
      // sometines GN can prefix an URI with an "all thesaurus" URI; only keep the last one
      if (key.indexOf('@@@') > -1) {
        key = key.split('@@@')[1]
      }
      const values = keyword.values as Record<string, string>
      const definitions = keyword.definitions as Record<string, string>
      const label = lang3 && lang3 in values ? values[lang3] : keyword.value
      const description =
        lang3 && lang3 in definitions ? definitions[lang3] : keyword.definition

      const matchedThesaurus = thesaurus.find(
        (thes) => keyword.thesaurusKey === thes.key
      )

      let bbox: [number, number, number, number] | undefined
      if (keyword.coordWest) {
        bbox = [
          parseFloat(keyword.coordWest),
          parseFloat(keyword.coordSouth as string),
          parseFloat(keyword.coordEast as string),
          parseFloat(keyword.coordNorth as string),
        ]
      }

      return {
        key,
        label,
        description,
        type: matchedThesaurus?.dname as KeywordType,
        thesaurus: {
          id: matchedThesaurus?.key,
          name: matchedThesaurus?.title,
          url: new URL(matchedThesaurus?.url as string),
          type: matchedThesaurus?.dname as KeywordType,
        },
        ...(bbox && { bbox }),
      } as Keyword
    })
  }

  userFeedbacksFromApi(userFeedback: any): UserFeedback {
    return {
      uuid: userFeedback.uuid,
      metadataUUID: userFeedback.metadataUUID,
      comment: userFeedback.comment,
      authorUserId: userFeedback.authorUserId.toString(),
      authorName: userFeedback.authorName,
      authorEmail: userFeedback.authorEmail,
      published: userFeedback.published,
      parentUuid: userFeedback.parentUuid ?? undefined,
      date: new Date(userFeedback.date),
    }
  }

  userFeedbacksToApi(
    userFeedback: UserFeedback
  ): Partial<UserFeedbackDTOApiModel> {
    return {
      uuid: userFeedback.uuid,
      metadataUUID: userFeedback.metadataUUID,
      comment: userFeedback.comment,
      authorUserId: Number.parseInt(userFeedback.authorUserId),
      authorName: userFeedback.authorName,
      authorEmail: userFeedback.authorEmail,
      published: userFeedback.published,
      parentUuid: userFeedback.parentUuid,
      date: userFeedback.date.getTime().toString(),
    }
  }

  async createUserFeedbackViewModel(
    baseUserFeedback: UserFeedback
  ): Promise<UserFeedbackViewModel> {
    const userAvatarUrl = await this.avatarService.getProfileIconUrl(
      baseUserFeedback.authorUserId?.toString()
    )

    return {
      ...baseUserFeedback,
      avatarUrl: userAvatarUrl,
    }
  }
}
