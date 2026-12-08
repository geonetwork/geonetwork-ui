import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Input,
  Output,
} from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import {
  DatasetFeatureAttribute,
  DatasetFeatureType,
} from '@geonetwork-ui/common/domain/model/record'
import {
  ButtonComponent,
  TextAreaComponent,
  TextInputComponent,
} from '@geonetwork-ui/ui/inputs'
import { ConfirmationDialogComponent } from '@geonetwork-ui/ui/elements'
import {
  ExpandableCellComponent,
  FormFieldWrapperComponent,
  SortableListComponent,
} from '@geonetwork-ui/ui/layout'
import { NgIconComponent, provideIcons } from '@ng-icons/core'
import { iconoirBin, iconoirNewTab, iconoirPlus } from '@ng-icons/iconoir'
import { TranslatePipe, TranslateService } from '@ngx-translate/core'

// list trimmed down from the GeoNetwork editor helper for gco:TypeName
const ATTRIBUTE_TYPE_SUGGESTIONS = [
  'BOOLEAN',
  'DATE',
  'DATETIME',
  'DOUBLE',
  'FLOAT',
  'INTEGER',
  'NUMERIC',
  'VARCHAR',
]

@Component({
  selector: 'gn-ui-form-field-feature-catalog',
  templateUrl: './form-field-feature-catalog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    ButtonComponent,
    ExpandableCellComponent,
    TextInputComponent,
    TextAreaComponent,
    FormFieldWrapperComponent,
    NgIconComponent,
    SortableListComponent,
    TranslatePipe,
  ],
  providers: [provideIcons({ iconoirNewTab, iconoirBin, iconoirPlus })],
})
export class FormFieldFeatureCatalogComponent {
  private dialog = inject(MatDialog)
  private translateService = inject(TranslateService)

  @Input() value: DatasetFeatureType[] = []
  @Output() valueChange = new EventEmitter<DatasetFeatureType[]>()

  attributeTypeSuggestions = ATTRIBUTE_TYPE_SUGGESTIONS

  get featureType(): DatasetFeatureType | undefined {
    return this.value?.[0]
  }

  createFeatureType() {
    this.valueChange.emit([{ name: '', description: '', attributes: [] }])
  }

  updateFeatureType(change: Partial<DatasetFeatureType>) {
    const [first, ...rest] = this.value
    this.valueChange.emit([{ ...first, ...change }, ...rest])
  }

  addAttribute() {
    this.updateAttributes([...this.featureType.attributes, { name: '' }])
  }

  updateAttribute(index: number, change: Partial<DatasetFeatureAttribute>) {
    this.updateAttributes(
      this.featureType.attributes.map((attribute, i) =>
        i === index ? { ...attribute, ...change } : attribute
      )
    )
  }

  updateAttributes(attributes: DatasetFeatureAttribute[]) {
    this.updateFeatureType({ attributes })
  }

  valuesLabel(attribute: DatasetFeatureAttribute): string {
    return (attribute.values ?? [])
      .map((value) => value.label || value.value)
      .join(', ')
  }

  confirmDeleteFeatureCatalog() {
    this.dialog
      .open(ConfirmationDialogComponent, {
        data: {
          title: this.translateService.instant(
            'editor.record.form.featureCatalog.deleteConfirmation.title'
          ),
          message: this.translateService.instant(
            'editor.record.form.featureCatalog.deleteConfirmation.message'
          ),
          confirmText: this.translateService.instant(
            'editor.record.form.featureCatalog.deleteConfirmation.confirmText'
          ),
          cancelText: this.translateService.instant(
            'editor.record.form.featureCatalog.deleteConfirmation.cancelText'
          ),
          focusCancel: true,
        },
        restoreFocus: true,
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.valueChange.emit([])
      })
  }
}
