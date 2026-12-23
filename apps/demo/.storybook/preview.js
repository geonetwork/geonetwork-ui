import { provideZoneChangeDetection } from '@angular/core'
import { ThemeService } from '@geonetwork-ui/util/shared'
import { applicationConfig } from '@storybook/angular'
import '!style-loader!css-loader!./styles.css'

ThemeService.applyCssVariables('#c82850', '#001638', '#212029', '#fdfbff')
export const tags = ['autodocs']
export const decorators = [
  // same change detection as in the apps
  applicationConfig({ providers: [provideZoneChangeDetection()] }),
]
