import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import {
  matArrowBackIos,
  matArrowForwardIos,
} from '@ng-icons/material-icons/baseline'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'

import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-previous-next-buttons',
  templateUrl: './previous-next-buttons.component.html',
  styleUrls: ['./previous-next-buttons.component.css'],
  standalone: true,
  imports: [
    TranslatePipe,
    ButtonComponent,
    NgIconComponent,
    TranslateDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    provideIcons({ matArrowBackIos, matArrowForwardIos }),
    provideNgIconsConfig({
      size: '0.875em',
    }),
  ],
})
export class PreviousNextButtonsComponent {
  @Input({ required: true }) isFirstPage: boolean
  @Input({ required: true }) isLastPage: boolean
  @Input() displayLabels = false
  @Output() previousPage = new EventEmitter<void>()
  @Output() nextPage = new EventEmitter<void>()
}
