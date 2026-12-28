import { AsyncPipe } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
} from '@angular/core'
import { NavigationEnd, Router } from '@angular/router'
import { AuthService } from '@geonetwork-ui/api/repository'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { UserAccountButtonComponent } from '@geonetwork-ui/ui/elements'
import { getGlobalConfig } from '@geonetwork-ui/util/app-config'
import { getIsMobile } from '@geonetwork-ui/util/shared'
import { of } from 'rxjs'
import { filter, map, startWith, switchMap } from 'rxjs/operators'

@Component({
  selector: 'datahub-login-button',
  templateUrl: './login-button.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [AsyncPipe, UserAccountButtonComponent],
  // takes no space (nor flex gap) when nothing is rendered
  host: { class: 'contents' },
})
export class LoginButtonComponent {
  private platformService = inject(PlatformServiceInterface)
  private authService = inject(AuthService)
  private router = inject(Router)

  @Input() showLabel = true

  isEnabled =
    getGlobalConfig().SHOW_LOGIN_BUTTON &&
    this.platformService.supportsAuthentication()
  isMobile$ = getIsMobile()

  session$ = this.platformService.isAnonymous().pipe(
    switchMap((isAnonymous) =>
      isAnonymous ? of(null) : this.platformService.getMe()
    ),
    map((user) => ({ user }))
  )

  loginUrl$ = this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    startWith(null),
    map(() => this.authService.loginUrl)
  )

  logOut() {
    // the backend redirects to the main portal or to an identity provider, possibly on
    // another host (hence `no-cors`): follow it in the background and stay on this page
    fetch(this.authService.logoutUrl, {
      mode: 'no-cors',
      credentials: 'include',
    }).finally(() => window.location.reload())
  }
}
