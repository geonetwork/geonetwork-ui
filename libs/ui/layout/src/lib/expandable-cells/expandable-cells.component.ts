import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  model,
} from '@angular/core'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { iconoirEnlarge, iconoirMinus } from '@ng-icons/iconoir'
import { ExpandableCellDirective } from './expandable-cell.directive'

@Component({
  selector: 'gn-ui-expandable-cells',
  templateUrl: './expandable-cells.component.html',
  styleUrls: ['./expandable-cells.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [ButtonComponent, NgIconComponent, NgTemplateOutlet],
  providers: [provideIcons({ iconoirEnlarge, iconoirMinus })],
  host: { class: 'contents' },
})
export class ExpandableCellsComponent {
  expanded = model<number | null>(null)
  cells = contentChildren(ExpandableCellDirective)

  activeCell = computed(() => this.cells()[this.expanded() ?? -1])

  toggle(index: number) {
    this.expanded.set(this.expanded() === index ? null : index)
  }
}
