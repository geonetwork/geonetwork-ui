import { inject } from '@angular/core'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { combineLatest, Observable } from 'rxjs'
import { map } from 'rxjs/operators'
import { Gn4SettingsService } from '../settings/gn4-settings.service'

/**
 * What the current user can do with the records. Internal part of Gn4Repository, which has to create it in an injection context.
 */
export class Gn4RecordPermissions {
  private platformService = inject(PlatformServiceInterface)
  private settingsService = inject(Gn4SettingsService)

  canEdit(record$: Observable<CatalogRecord | null>): Observable<boolean> {
    return combineLatest([
      record$,
      this.settingsService.allowEditHarvested$,
    ]).pipe(
      map(([record, allowEditHarvested]) =>
        record ? this.isEditable(record, allowEditHarvested) : false
      )
    )
  }

  getGroupToDuplicateInto(): Observable<string> {
    return this.platformService.getUserPermissionsByGroup().pipe(
      map((permissions) => {
        const groupId =
          permissions.find((p) => p.canApprove)?.groupId?.toString() ??
          permissions.find((p) => p.canEdit)?.groupId?.toString()
        if (!groupId)
          throw new Error(
            'Current user has no writable group to duplicate into'
          )
        return groupId
      })
    )
  }

  private isEditable(
    record: CatalogRecord,
    allowEditHarvested: boolean
  ): boolean {
    return ((this.platformService.supportsAuthentication() &&
      record.extras?.['edit'] &&
      (!record.extras?.['isHarvested'] || allowEditHarvested)) ??
      false) as boolean
  }
}
