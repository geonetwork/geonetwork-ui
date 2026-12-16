import { NgTemplateOutlet } from '@angular/common'
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  linkedSignal,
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

  // only clicks on the cells animate: a collapse requested from outside (e.g. before a drag) is instant
  private change = linkedSignal<
    number | null,
    { fromClick: boolean; index: number | null }
  >({
    source: this.expanded,
    computation: (index, previous) => ({
      fromClick: previous?.value.index === index && previous.value.fromClick,
      index,
    }),
  })
  animated = computed(() => this.change().fromClick)
  activeCell = computed(() => this.cells()[this.expanded() ?? -1])

  toggle(index: number) {
    const expanded = this.expanded() === index ? null : index
    this.change.set({ fromClick: true, index: expanded })
    this.expanded.set(expanded)
  }
}
