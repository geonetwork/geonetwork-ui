import { Component, ChangeDetectionStrategy } from '@angular/core'

@Component({
  selector: 'gn-ui-spinning-loader',
  templateUrl: './spinning-loader.component.html',
  styleUrls: ['./spinning-loader.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class SpinningLoaderComponent {}
