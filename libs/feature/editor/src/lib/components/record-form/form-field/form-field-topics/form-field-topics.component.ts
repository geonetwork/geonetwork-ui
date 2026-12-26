import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core'

import {
  BadgeComponent,
  DropdownMultiselectComponent,
} from '@geonetwork-ui/ui/inputs'
import { TranslatePipe, TranslateService } from '@ngx-translate/core'
import { ISO_TOPICS } from '../../../../fields.config'

@Component({
  selector: 'gn-ui-form-field-topics',
  standalone: true,
  imports: [BadgeComponent, TranslatePipe, DropdownMultiselectComponent],
  templateUrl: './form-field-topics.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './form-field-topics.component.css',
})
export class FormFieldTopicsComponent {
  private translateService = inject(TranslateService)

  topics: string[] = []
  @Input() set value(topics: string[]) {
    this.topics = topics
  }
  @Output() valueChange: EventEmitter<string[]> = new EventEmitter()
  availableTopics = ISO_TOPICS.map((topic) => {
    return {
      label: this.translateService.instant(topic.label),
      value: topic.value,
    }
  })

  handleItemSelection(selectedItems: string[]) {
    this.topics = selectedItems
    this.valueChange.emit(this.topics)
  }

  removeTopic(topic: string) {
    this.topics = this.topics.filter((t) => t !== topic)
    this.valueChange.emit(this.topics)
  }

  getTranslatedTopic(topic: string) {
    const topicKey = this.availableTopics.find(
      (avail) => avail.value === topic
    )?.label
    return topicKey ? this.translateService.instant(topicKey) : ''
  }
}
