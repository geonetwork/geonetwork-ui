import { Component, ChangeDetectionStrategy } from '@angular/core'
import { TranslateDirective } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-spinning-loader',
  templateUrl: './spinning-loader.component.html',
  styleUrls: ['./spinning-loader.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [TranslateDirective],
})
export class SpinningLoaderComponent {}
