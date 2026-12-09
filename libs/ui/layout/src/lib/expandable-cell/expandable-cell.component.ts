import { ChangeDetectionStrategy, Component, input, model } from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { iconoirEnlarge, iconoirMinus } from '@ng-icons/iconoir'

@Component({
  selector: 'gn-ui-expandable-cell',
  templateUrl: './expandable-cell.component.html',
  styleUrls: ['./expandable-cell.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [ButtonComponent, NgIconComponent],
  providers: [provideIcons({ iconoirEnlarge, iconoirMinus })],
  host: { class: 'contents' },
})
export class ExpandableCellComponent {
  label = input('')
  preview = input('')
  expanded = model(false)
  animated = input(true)
}
