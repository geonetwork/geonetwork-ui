import {
  APP_BOOTSTRAP_LISTENER,
  ChangeDetectorRef,
  inject,
  NgZone,
  provideZoneChangeDetection,
} from '@angular/core'
import { ThemeService } from '@geonetwork-ui/util/shared'
import { applicationConfig } from '@storybook/angular'
import '!style-loader!css-loader!./styles.css'

ThemeService.applyCssVariables('#c82850', '#001638', '#212029', '#fdfbff')
export const tags = ['autodocs']

// Storybook wraps each story in a component without change detection strategy,
// i.e. OnPush since Angular 22: check it whenever something happens in the zone
const refreshStoryWrapper = {
  provide: APP_BOOTSTRAP_LISTENER,
  multi: true,
  useFactory: () => {
    const zone = inject(NgZone)
    return (wrapper) => {
      const changeDetector = wrapper.injector.get(ChangeDetectorRef)
      const subscription = zone.onUnstable.subscribe(() =>
        changeDetector.markForCheck()
      )
      wrapper.onDestroy(() => subscription.unsubscribe())
    }
  },
}

export const decorators = [
  // same change detection as in the apps
  applicationConfig({
    providers: [provideZoneChangeDetection(), refreshStoryWrapper],
  }),
]
