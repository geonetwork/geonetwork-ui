import { inject, Injectable, InjectionToken } from '@angular/core'
import { toLang2, toLang3 } from '@geonetwork-ui/util/i18n'
import { replaceUrlPlaceholder } from '@geonetwork-ui/util/shared'
import { TranslateService } from '@ngx-translate/core'
import { Location } from '@angular/common'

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

  baseLoginUrl = this.baseLoginUrlToken || DEFAULT_GN4_LOGIN_URL
  baseLogoutUrl = this.baseLogoutUrlToken || DEFAULT_GN4_LOGOUT_URL
  baseSettingsUrl = this.baseSettingsUrlToken || DEFAULT_GN4_SETTINGS_URL

  get loginUrl() {
    let baseUrl = this.baseLoginUrl
    const locationHasQueryParams = !!new URL(
      this.location.path(),
      window.location.href
    ).search
    // this is specific to georchestra login URL based on a ?login query param
    if (baseUrl.startsWith('${current_url}?') && locationHasQueryParams) {
      baseUrl = baseUrl.replace('?', '&')
    }
    const currentPath = this.location.prepareExternalUrl(this.location.path())
    const currentUrl = new URL(currentPath, window.location.href).toString()
    baseUrl = replaceUrlPlaceholder(baseUrl, '${current_url}', currentUrl)
    baseUrl = replaceUrlPlaceholder(baseUrl, '${current_path}', currentPath)
    return baseUrl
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
