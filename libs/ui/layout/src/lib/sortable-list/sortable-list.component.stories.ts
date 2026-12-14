import { importProvidersFrom } from '@angular/core'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import {
  applicationConfig,
  Meta,
  moduleMetadata,
  StoryObj,
} from '@storybook/angular'
import { SortableListComponent } from './sortable-list.component'
import {
  DatePickerComponent,
  DateRangePickerComponent,
} from '@geonetwork-ui/ui/inputs'
import { provideI18n } from '@geonetwork-ui/util/i18n'

export default {
  title: 'Layout/SortableListComponent',
  component: SortableListComponent,
  decorators: [
    moduleMetadata({
      imports: [DateRangePickerComponent, DatePickerComponent],
    }),
    applicationConfig({
      // FIXME: BrowserAnimationsModule needed only for DateRangePickerComponent
      providers: [importProvidersFrom(BrowserAnimationsModule), provideI18n()],
    }),
  ],
  argTypes: {
    startDateChange: { action: 'startDateChange' },
    endDateChange: { action: 'endDateChange' },
    dateChange: { action: 'dateChange' },
    itemsOrderChange: { action: 'itemsOrderChange' },
  },
} as Meta<SortableListComponent>

export const TemporalExtents: StoryObj<SortableListComponent> = {
  args: {
    items: [
      {
        startDate: new Date('1977-05-25'),
        endDate: new Date('1977-05-26'),
      },
      {
        endDate: new Date('1978-05-25'),
      },
      {
        date: new Date('1979-05-25'),
      },
      {
        startDate: new Date('1977-06-25'),
      },
      {},
    ],
  },
  render: (args) => ({
    props: args,
    template: `
<gn-ui-sortable-list [items]="items" (itemsOrderChange)="itemsOrderChange($event)" [elementTemplate]='template'>
</gn-ui-sortable-list>
<ng-template #template let-item>
  @if (item.date) {
  <gn-ui-date-picker
    [date]="item.date"
    (dateChange)="dateChange($event)">
  </gn-ui-date-picker>
  } @else {
  <gn-ui-date-range-picker
    [startDate]="item.startDate"
    [endDate]="item.endDate"
    (startDateChange)="startDateChange($event)"
    (endDateChange)="endDateChange($event)">
  </gn-ui-date-range-picker>
  }
</ng-template>
    `,
  }),
}

export const TopAlignedControls: StoryObj<SortableListComponent> = {
  args: {
    items: [
      'A short item',
      'A longer item\nspanning\nseveral lines',
      'Another item\non two lines',
    ],
  },
  render: (args) => ({
    props: args,
    template: `
<gn-ui-sortable-list
  [items]="items"
  (itemsOrderChange)="itemsOrderChange($event)"
  [elementTemplate]="template"
  style="--gn-ui-sortable-list-controls-align: flex-start; --gn-ui-sortable-list-controls-margin-top: 12px"
></gn-ui-sortable-list>
<ng-template #template let-item>
  <div class="border border-gray-300 rounded p-3 whitespace-pre-line">{{ item }}</div>
</ng-template>
    `,
  }),
}
