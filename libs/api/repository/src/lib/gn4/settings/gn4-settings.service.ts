import { Injectable, inject } from '@angular/core'
import { SiteApiService } from '@geonetwork-ui/data-access/gn4'
import { defer, Observable } from 'rxjs'
import { map, shareReplay } from 'rxjs/operators'

const SETTING_KEYS = [
  'system/users/identicon',
  'system/harvester/enableEditing',
  'system/userFeedback/enable',
  'system/platform/version',
] as const
type SettingKey = (typeof SETTING_KEYS)[number]

@Injectable({
  providedIn: 'root',
})
export class Gn4SettingsService {
  private siteApiService = inject(SiteApiService)

  private settings$ = defer(() =>
    this.siteApiService.getSettingsSet(undefined, [...SETTING_KEYS])
  ).pipe(shareReplay({ bufferSize: 1, refCount: false }))

  public identicon$: Observable<string> = this.getSettingsSetValueByKey(
    'system/users/identicon'
  )

  public allowEditHarvested$: Observable<boolean> =
    this.getSettingsSetValueByKey('system/harvester/enableEditing')

  public allowFeedbacks$: Observable<boolean> = this.getSettingsSetValueByKey(
    'system/userFeedback/enable'
  )

  public apiVersion$: Observable<string> = this.getSettingsSetValueByKey(
    'system/platform/version'
  )

  private getSettingsSetValueByKey<T extends string | boolean>(
    key: SettingKey
  ): Observable<T> {
    return this.settings$.pipe(
      map((settings) => (settings as Record<string, T>)[key])
    )
  }
}
