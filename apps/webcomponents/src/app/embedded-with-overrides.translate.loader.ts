import {
  getCustomTranslations,
  isConfigLoaded,
} from '@geonetwork-ui/util/app-config'
import { EmbeddedTranslateLoader } from '@geonetwork-ui/util/i18n/embedded-translate-loader'
import { map } from 'rxjs/operators'

/**
 * This loader extends the embedded one with the custom translations defined in the app configuration
 * Most web components do not use a configuration file, in which case only the embedded translations are used
 */
export class EmbeddedWithOverridesTranslateLoader extends EmbeddedTranslateLoader {
  getTranslation(lang: string) {
    const baseLang = lang.substring(0, 2) // removing the right part of e.g. en_EN
    return super.getTranslation(baseLang).pipe(
      map((translations) => ({
        ...translations,
        ...(isConfigLoaded() ? getCustomTranslations(baseLang) : {}),
      }))
    )
  }
}
