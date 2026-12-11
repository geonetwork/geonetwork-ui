import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  Input,
  Output,
  signal,
} from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import {
  DatasetFeatureAttribute,
  DatasetFeatureAttributeValue,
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

type ExpandableAttributeCell = 'description' | 'values'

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

  private expandedCells = signal<
    Record<number, { cell: ExpandableAttributeCell | null; animated: boolean }>
  >({})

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

  addValue(attributeIndex: number) {
    const values = this.featureType.attributes[attributeIndex].values ?? []
    this.updateAttribute(attributeIndex, { values: [...values, { value: '' }] })
  }

  updateValue(
    attributeIndex: number,
    valueIndex: number,
    change: Partial<DatasetFeatureAttributeValue>
  ) {
    this.updateAttribute(attributeIndex, {
      values: this.featureType.attributes[attributeIndex].values.map(
        (value, i) => (i === valueIndex ? { ...value, ...change } : value)
      ),
    })
  }

  isCellExpanded(
    attributeIndex: number,
    cell: ExpandableAttributeCell
  ): boolean {
    return this.expandedCells()[attributeIndex]?.cell === cell
  }

  // switching between the cells of a row is instant, a collapse then expand would be slow
  isRowAnimated(attributeIndex: number): boolean {
    return this.expandedCells()[attributeIndex]?.animated ?? true
  }

  collapseCells() {
    this.expandedCells.update((cells) =>
      Object.fromEntries(
        Object.keys(cells).map((index) => [
          index,
          { cell: null, animated: false },
        ])
      )
    )
  }

  setExpandedCell(
    attributeIndex: number,
    cell: ExpandableAttributeCell,
    expanded: boolean
  ) {
    this.expandedCells.update((cells) => {
      if (expanded)
        return {
          ...cells,
          [attributeIndex]: { cell, animated: !cells[attributeIndex]?.cell },
        }
      const rest = { ...cells }
      delete rest[attributeIndex]
      return rest
    })
  }

  updateAttributes(attributes: DatasetFeatureAttribute[]) {
    this.updateFeatureType({ attributes })
  }

  valuesLabel(attribute: DatasetFeatureAttribute): string {
    return (attribute.values ?? [])
      .map((value) => value.label || value.value)
      .filter(Boolean)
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
