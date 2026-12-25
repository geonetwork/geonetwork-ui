import { inject, Injectable, InjectionToken } from '@angular/core'
import { toLang2, toLang3 } from '@geonetwork-ui/util/i18n'
import { TranslateService } from '@ngx-translate/core'
import { Location, PlatformLocation } from '@angular/common'

export const DEFAULT_GN4_LOGIN_URL = `/geonetwork/srv/\${lang3}/catalog.signin?redirect=\${current_url}`
export const LOGIN_URL = new InjectionToken<string>('loginUrl')

export const DEFAULT_GN4_LOGOUT_URL = `/geonetwork/signout`
export const LOGOUT_URL = new InjectionToken<string>('logoutUrl')

export const DEFAULT_GN4_SETTINGS_URL = `/geonetwork/srv/\${lang3}/admin.console#/organization/users?userOrGroup=`
export const SETTINGS_URL = new InjectionToken<string>('settingsUrl')

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private baseLoginUrlToken = inject(LOGIN_URL, { optional: true })
  private baseLogoutUrlToken = inject(LOGOUT_URL, { optional: true })
  private baseSettingsUrlToken = inject(SETTINGS_URL, { optional: true })
  private translateService = inject(TranslateService)
  private location = inject(Location)
  // gives the URL of the page on the server too, unlike window.location
  private platformLocation = inject(PlatformLocation)

  baseLoginUrl = this.baseLoginUrlToken || DEFAULT_GN4_LOGIN_URL
  baseLogoutUrl = this.baseLogoutUrlToken || DEFAULT_GN4_LOGOUT_URL
  baseSettingsUrl = this.baseSettingsUrlToken || DEFAULT_GN4_SETTINGS_URL

  get loginUrl() {
    let baseUrl = this.baseLoginUrl
    const locationHasQueryParams = !!new URL(
      this.location.path(),
      this.platformLocation.href
    ).search
    // this is specific to georchestra login URL based on a ?login query param
    if (baseUrl.startsWith('${current_url}?') && locationHasQueryParams) {
      baseUrl = baseUrl.replace('?', '&')
    }
    return baseUrl
      .replace(
        '${current_url}',
        new URL(
          this.location.prepareExternalUrl(this.location.path()),
          this.platformLocation.href
        ).toString()
      )
      .replace(
        '${current_path}',
        this.location.prepareExternalUrl(this.location.path())
      )
      .replace('${lang2}', toLang2(this.translateService.getCurrentLang()))
      .replace('${lang3}', toLang3(this.translateService.getCurrentLang()))
  }

  get logoutUrl() {
    return this.baseLogoutUrl
  }

  get settingsUrl() {
    return this.baseSettingsUrl.replace(
      '${lang3}',
      toLang3(this.translateService.getCurrentLang())
    )
  }
}
