import { inject, Injectable } from '@angular/core'
import { PublicationVersionError } from '@geonetwork-ui/common/domain/model/error'
import { RecordKind } from '@geonetwork-ui/common/domain/model/record'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { TranslateService } from '@ngx-translate/core'

@Injectable({ providedIn: 'root' })
export class EditNotificationsService {
  private notificationsService = inject(NotificationsService)
  private translateService = inject(TranslateService)

  showSaveError(error: Error, recordKind: RecordKind) {
    if (error instanceof PublicationVersionError) {
      this.notificationsService.showNotification(
        {
          type: 'error',
          title: this.translateService.instant(
            'editor.record.publishVersionError.title',
            { recordKind }
          ),
          text: this.translateService.instant(
            'editor.record.publishVersionError.body',
            { currentVersion: error.detectedApiVersion, recordKind }
          ),
          closeMessage: this.translateService.instant(
            'editor.record.publishVersionError.closeMessage',
            { recordKind }
          ),
        },
        undefined,
        error
      )
    } else {
      this.notificationsService.showNotification(
        {
          type: 'error',
          title: this.translateService.instant(
            'editor.record.publishError.title',
            { recordKind }
          ),
          text: `${this.translateService.instant(
            'editor.record.publishError.body',
            { recordKind }
          )} ${error.message}`,
          closeMessage: this.translateService.instant(
            'editor.record.publishError.closeMessage',
            { recordKind }
          ),
        },
        undefined,
        error
      )
    }
  }

  showSaveSuccess(recordKind: RecordKind) {
    this.notificationsService.showNotification(
      {
        type: 'success',
        title: this.translateService.instant(
          'editor.record.publishSuccess.title',
          { recordKind }
        ),
        text: `${this.translateService.instant(
          'editor.record.publishSuccess.body',
          { recordKind }
        )}`,
      },
      2500
    )
  }
}
