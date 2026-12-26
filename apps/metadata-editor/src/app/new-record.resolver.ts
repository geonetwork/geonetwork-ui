import { inject, Injectable } from '@angular/core'
import {
  CatalogRecord,
  Individual,
  Organization,
} from '@geonetwork-ui/common/domain/model/record'
import { Observable, of } from 'rxjs'
import { map, switchMap } from 'rxjs/operators'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { OrganizationsServiceInterface } from '@geonetwork-ui/common/domain/organizations.service.interface'
import { TranslateService } from '@ngx-translate/core'
import { NOT_KNOWN_CONSTRAINT } from '@geonetwork-ui/feature/editor'
import { getOptionalEditorConfig } from '@geonetwork-ui/util/app-config'

@Injectable({
  providedIn: 'root',
})
export class NewRecordResolver {
  private platformService = inject(PlatformServiceInterface)
  private organizationsServiceInterface = inject(OrganizationsServiceInterface)
  private translateService = inject(TranslateService)

  resolve(): Observable<[CatalogRecord, string, boolean]> {
    const defaultLang =
      getOptionalEditorConfig()?.NEW_RECORD_DEFAULT_LANGUAGE ??
      this.translateService.currentLang
    return this.getCurrentUserAsPointOfContact().pipe(
      map((userContact): [CatalogRecord, string, boolean] => {
        const recordKind = 'dataset'
        const catalogRecord: CatalogRecord = {
          kind: recordKind,
          status: 'ongoing',
          uniqueIdentifier: null as unknown as string,
          title: this.translateService.instant('editor.new.record.title', {
            recordKind,
          }),
          abstract: '',
          overviews: [],
          ownerOrganization: {
            name: 'Owner organization',
          },
          recordUpdated: new Date(),
          updateFrequency: 'unknown',
          otherLanguages: [],
          defaultLanguage: defaultLang,
          topics: [],
          keywords: [],
          licenses: [],
          legalConstraints: [NOT_KNOWN_CONSTRAINT],
          securityConstraints: [],
          otherConstraints: [],
          contacts: userContact ? [userContact] : [],
          contactsForResource: userContact ? [userContact] : [],
          lineage: '',
          sourceRecords: [],
          associatedRecords: [],
          onlineResources: [],
          spatialExtents: [],
          temporalExtents: [],
        }
        return [catalogRecord, null as unknown as string, false]
      })
    )
  }

  getCurrentUserAsPointOfContact(): Observable<Individual | null> {
    return this.platformService.getMe().pipe(
      switchMap((user) => {
        if (!user) {
          // todo: maybe notify the user that they need to log in?
          return of(null)
        }

        return this.organizationsServiceInterface.organisations$.pipe(
          map((organizations) => {
            let organization = organizations.find(
              (org) => org.name === user.organisation
            )

            if (!organization) {
              organization = {
                name: '',
              } as Organization
            }

            const individual: Individual = {
              email: user.email ?? '',
              address: '',
              firstName: user.name ?? '',
              lastName: user.surname ?? '',
              role: 'point_of_contact',
              organization: organization,
            }

            return individual
          })
        )
      })
    )
  }
}
