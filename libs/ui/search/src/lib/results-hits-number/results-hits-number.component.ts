import { Component, Input, ChangeDetectionStrategy } from '@angular/core'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-results-hits-number',
  templateUrl: './results-hits-number.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, TranslateDirective],
})
export class ResultsHitsNumberComponent {
  @Input() hits: number
  @Input() loading: boolean
}
