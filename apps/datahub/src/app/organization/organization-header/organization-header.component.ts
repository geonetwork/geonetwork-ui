import {
  ChangeDetectionStrategy,
  Component,
  Input,
  inject,
} from '@angular/core'
import { RouterFacade } from '@geonetwork-ui/feature/router'
import { Organization } from '@geonetwork-ui/common/domain/model/record'
import { LanguageSwitcherComponent } from '@geonetwork-ui/ui/catalog'
import { ErrorType } from '@geonetwork-ui/ui/elements'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { getGlobalConfig, getThemeConfig } from '@geonetwork-ui/util/app-config'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import { matArrowBack } from '@ng-icons/material-icons/baseline'
import {
  matFolderOutline,
  matOpenInNewOutline,
} from '@ng-icons/material-icons/outline'
import { TranslateDirective } from '@ngx-translate/core'
import { ROUTER_ROUTE_ORGANIZATIONS } from '../../router/constants'

@Component({
  selector: 'datahub-organization-header',
  templateUrl: './organization-header.component.html',
  styleUrls: ['./organization-header.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    TranslateDirective,
    NgIconComponent,
    LanguageSwitcherComponent,
    ButtonComponent,
  ],
  providers: [
    provideIcons({ matFolderOutline, matOpenInNewOutline, matArrowBack }),
    provideNgIconsConfig({
      size: '1.5em',
    }),
  ],
})
export class OrganizationHeaderComponent {
  private routerFacade = inject(RouterFacade)

  @Input() organization?: Organization

  backgroundCss =
    getThemeConfig().HEADER_BACKGROUND ||
    `center /cover url('assets/img/header_bg.webp')`
  foregroundColor = getThemeConfig().HEADER_FOREGROUND_COLOR || '#ffffff'
  showLanguageSwitcher = (getGlobalConfig().LANGUAGES?.length ?? 0) > 0

  back() {
    this.routerFacade.back(`/${ROUTER_ROUTE_ORGANIZATIONS}`)
  }

  protected readonly errorTypes = ErrorType
}
