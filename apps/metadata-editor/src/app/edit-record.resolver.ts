import { Injectable, inject } from '@angular/core'
import { ActivatedRouteSnapshot } from '@angular/router'
import { catchError, EMPTY, Observable } from 'rxjs'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { NotificationsService } from '@geonetwork-ui/feature/notifications'
import { TranslateService } from '@ngx-translate/core'
import { RecordsRepositoryInterface } from '@geonetwork-ui/common/domain/repository/records-repository.interface'

@Injectable({
  providedIn: 'root',
})
export class EditRecordResolver {
  private recordsRepository = inject(RecordsRepositoryInterface)
  private notificationsService = inject(NotificationsService)
  private translateService = inject(TranslateService)

  resolve(
    route: ActivatedRouteSnapshot
  ): Observable<[CatalogRecord, string, boolean]> {
    // FIXME: The `disableDraft` behavior should be handled in the repository, by overloading the DISABLE_DRAFT token through the DI system.
    const disableDraft = route.data['disableDraft']
    const opened$ = this.recordsRepository.openRecordForEdition(
      route.paramMap.get('uuid') as string,
      disableDraft
    ) as Observable<[CatalogRecord, string, boolean]>
    return opened$.pipe(
      catchError((error) => {
        this.notificationsService.showNotification(
          {
            type: 'error',
            title: this.translateService.instant(
              'editor.record.loadError.title'
            ),
            text: `${this.translateService.instant(
              'editor.record.loadError.body'
            )} ${error.message}`,
            closeMessage: this.translateService.instant(
              'editor.record.loadError.closeMessage'
            ),
          },
          undefined,
          error
        )
        return EMPTY
      })
    )
  }
}
