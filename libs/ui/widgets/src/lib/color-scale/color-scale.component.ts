import { Component, ChangeDetectionStrategy } from '@angular/core'

@Component({
  selector: 'gn-ui-color-scale',
  templateUrl: './color-scale.component.html',
  styleUrls: ['./color-scale.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class ColorScaleComponent {}
