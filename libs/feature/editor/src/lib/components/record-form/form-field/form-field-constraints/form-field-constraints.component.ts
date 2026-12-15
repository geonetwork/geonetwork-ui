import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core'

import { SortableListComponent } from '@geonetwork-ui/ui/layout'
import { ConstraintCardComponent } from '../../../constraint-card/constraint-card.component'
import { Constraint } from '@geonetwork-ui/common/domain/model/record'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { marker } from '@biesbjerg/ngx-translate-extract-marker'
import { TranslatePipe } from '@ngx-translate/core'
import {
  NgIconComponent,
  provideIcons,
  provideNgIconsConfig,
} from '@ng-icons/core'
import { iconoirPlus } from '@ng-icons/iconoir'
import { FormFieldModel } from '../../../../models'

marker('editor.record.form.constraint.add.legalConstraints')
marker('editor.record.form.constraint.add.securityConstraints')
marker('editor.record.form.constraint.add.otherConstraints')
marker('editor.record.form.constraint.header.legalConstraints')
marker('editor.record.form.constraint.header.securityConstraints')
marker('editor.record.form.constraint.header.otherConstraints')

@Component({
  selector: 'gn-ui-form-field-constraints',
  imports: [
    SortableListComponent,
    ConstraintCardComponent,
    ButtonComponent,
    NgIconComponent,
    TranslatePipe,
  ],
  providers: [
    provideIcons({ iconoirPlus }),
    provideNgIconsConfig({
      size: '1.5rem',
    }),
  ],
  templateUrl: './form-field-constraints.component.html',
  styleUrls: ['./form-field-constraints.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class FormFieldConstraintsComponent implements OnInit {
  @Input() label: string
  @Input() value: Constraint[]
  @Input() constraintType: FormFieldModel
  @Output() valueChange = new EventEmitter<Constraint[]>()

  constraintsHeader = ''
  additionalConstraintsButtonLabel = ''

  ngOnInit() {
    this.additionalConstraintsButtonLabel = `editor.record.form.constraint.add.${this.constraintType}`
    this.constraintsHeader = `editor.record.form.constraint.header.${this.constraintType}`
  }

  handleConstraintChange(constraint: Constraint, index: number) {
    const newValue = [...this.value]
    newValue[index] = constraint
    this.valueChange.emit(newValue)
  }

  handleConstraintsOrderChange(constraints: Constraint[]) {
    const updatedConstraints = [...constraints]
    this.valueChange.emit(updatedConstraints)
  }

  // FIXME: create the new element with createNewElementFn to apply the field newElementTemplate
  addConstraintSectionToDisplay() {
    const updatedConstraints = [...this.value]
    updatedConstraints.push({ text: '' }) // url?
    this.valueChange.emit(updatedConstraints)
  }
}
