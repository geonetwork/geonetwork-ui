import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core'
import { MapContext } from '@geospatial-sdk/core'
import { createLegendFromLayer } from '@geospatial-sdk/legend'

@Component({
  selector: 'gn-ui-map-legend',
  templateUrl: './map-legend.component.html',
  standalone: true,
  styleUrls: ['./map-legend.component.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
})
export class MapLegendComponent implements OnChanges {
  private changeDetector = inject(ChangeDetectorRef)

  @Input() context: MapContext | null
  @Output() legendStatusChange = new EventEmitter<boolean>()
  legendHTML: HTMLElement | false | null

  async ngOnChanges(changes: SimpleChanges) {
    if ('context' in changes) {
      const mapContext = changes['context'].currentValue
      if (mapContext?.layers && mapContext.layers.length > 0) {
        const mapContextLayer = mapContext.layers[0]
        this.legendHTML = await createLegendFromLayer(mapContextLayer)
        this.changeDetector.markForCheck()
        if (this.legendHTML) {
          this.legendStatusChange.emit(true)
        }
      } else {
        this.legendHTML = false
        this.legendStatusChange.emit(false)
      }
    }
  }
}
