import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { CommonModule } from '@angular/common'
import { TranslateDirective } from '@ngx-translate/core'
import { DatasetFeatureCatalog } from '@geonetwork-ui/common/domain/model/record'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { FeatureCatalogListComponent } from '@geonetwork-ui/ui/elements'
import { SearchFeatureCatalogComponent } from '@geonetwork-ui/ui/inputs'
import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay'

@Component({
  selector: 'datahub-record-feature-catalog',
  templateUrl: './record-feature-catalog.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    TranslateDirective,
    SearchFeatureCatalogComponent,
    FeatureCatalogListComponent,
    OverlayModule,
  ],
})
export class RecordFeatureCatalogComponent implements OnInit {
  readonly metadataViewFacade = inject(MdViewFacade)
  private destroyRef = inject(DestroyRef)

  filteredFeatureCatalog: DatasetFeatureCatalog | null | undefined

  protected overlayPositions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'top',
    },
  ]

  ngOnInit(): void {
    this.metadataViewFacade.featureCatalog$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((catalog) => {
        this.filteredFeatureCatalog = catalog
      })
  }

  onFilteredFeatureCatalogChange(catalog: DatasetFeatureCatalog) {
    this.filteredFeatureCatalog = catalog
  }
}
