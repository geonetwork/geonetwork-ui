import { CommonModule } from '@angular/common'
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  SimpleChanges,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core'
import { KindBadgeComponent } from '@geonetwork-ui/ui/elements'
import { Choice, InlineFilterComponent } from '@geonetwork-ui/ui/inputs'
import { TranslatePipe } from '@ngx-translate/core'

@Component({
  selector: 'gn-ui-results-hits-search-kind',
  templateUrl: './results-hits-search-kind.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    InlineFilterComponent,
    KindBadgeComponent,
    TranslatePipe,
  ],
})
export class ResultsHitsSearchKindComponent implements OnChanges {
  @Input() selected: string[] = []
  @Input() choices: Choice<string>[] = []
  @Output() selectionChanged = new EventEmitter<string[]>()

  availableChoices: Choice<string>[] = []

  ngOnChanges(changes: SimpleChanges) {
    if (changes.choices && changes.choices.currentValue) {
      this.availableChoices = this.buildFilterChoices(this.choices)
    }
  }

  buildFilterChoices(availableValues: Choice<string>[]) {
    return [
      ...[
        {
          label: 'all',
          value: 'all',
        },
      ],
      ...availableValues,
    ]
  }

  onSelectedValues(values: string[]) {
    const selectedValues = values.includes('all')
      ? []
      : values.length > 1
        ? [values[values.length - 1]]
        : values

    this.selectionChanged.emit(selectedValues)
  }

  isSelectedChoice(choiceValue: string) {
    return this.selected.includes(choiceValue)
  }

  isAllChoice(choiceValue: string) {
    return this.selected.length === 0 && choiceValue === 'all'
  }
}
