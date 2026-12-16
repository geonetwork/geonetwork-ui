import {
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from '@storybook/angular'
import { ExpandableCellsComponent } from './expandable-cells.component'
import { ExpandableCellDirective } from './expandable-cell.directive'
import { TextAreaComponent, TextInputComponent } from '@geonetwork-ui/ui/inputs'

type StoryArgs = ExpandableCellsComponent & {
  description: string
  values: string
}

export default {
  title: 'Layout/ExpandableCellsComponent',
  component: ExpandableCellsComponent,
  decorators: [
    moduleMetadata({
      imports: [ExpandableCellDirective, TextInputComponent, TextAreaComponent],
    }),
    componentWrapperDecorator(
      (story) =>
        `<div style="max-width: 800px; --gn-ui-text-input-rounded: 8px; --gn-ui-text-input-padding: 14px">${story}</div>`
    ),
  ],
  argTypes: {
    expanded: {
      control: 'select',
      options: [null, 0, 1],
    },
    expandedChange: { action: 'expandedChange' },
  },
} as Meta<StoryArgs>

export const Primary: StoryObj<StoryArgs> = {
  args: {
    expanded: null,
    description:
      'Tells whether the section is part of the cycling network: yes, no, option or variant',
    values: 'Yes, No, Option, Variant',
  },
  render: (args) => ({
    props: args,
    template: `
    <div class="grid grid-cols-[1fr_1fr_1fr_0.6fr] gap-1">
      <gn-ui-text-input value="velo_plus"></gn-ui-text-input>
      <gn-ui-text-input value="VARCHAR"></gn-ui-text-input>
      <gn-ui-expandable-cells [(expanded)]="expanded" (expandedChange)="expandedChange($event)">
        <ng-template gnUiExpandableCell label="Description" [preview]="description">
          <gn-ui-text-area [value]="description" extraClass="border-0 min-h-[136px]"></gn-ui-text-area>
        </ng-template>
        <ng-template gnUiExpandableCell label="Values" [preview]="values">
          <div class="p-3">{{ values }}</div>
        </ng-template>
      </gn-ui-expandable-cells>
    </div>`,
  }),
}

export const Empty: StoryObj<StoryArgs> = {
  ...Primary,
  args: { ...Primary.args, description: '', values: '' },
}

export const Expanded: StoryObj<StoryArgs> = {
  ...Primary,
  args: { ...Primary.args, expanded: 0 },
}
