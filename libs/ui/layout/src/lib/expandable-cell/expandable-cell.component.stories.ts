import {
  argsToTemplate,
  componentWrapperDecorator,
  Meta,
  moduleMetadata,
  StoryObj,
} from '@storybook/angular'
import { ExpandableCellComponent } from './expandable-cell.component'
import { TextAreaComponent, TextInputComponent } from '@geonetwork-ui/ui/inputs'

export default {
  title: 'Layout/ExpandableCellComponent',
  component: ExpandableCellComponent,
  decorators: [
    moduleMetadata({ imports: [TextInputComponent, TextAreaComponent] }),
    componentWrapperDecorator(
      (story) =>
        `<div style="max-width: 800px; --gn-ui-text-input-rounded: 8px; --gn-ui-text-input-padding: 14px">${story}</div>`
    ),
  ],
} as Meta<ExpandableCellComponent>

export const Primary: StoryObj<ExpandableCellComponent> = {
  args: {
    label: 'Description',
    preview:
      'Tells whether the section is part of the cycling network: yes, no, option or variant',
    expanded: false,
    animated: true,
  },
  render: (args) => ({
    props: args,
    template: `
    <div class="grid grid-cols-[1fr_1fr_160px] gap-1">
      <gn-ui-text-input value="velo_plus"></gn-ui-text-input>
      <gn-ui-text-input value="VARCHAR"></gn-ui-text-input>
      <gn-ui-expandable-cell ${argsToTemplate(args)}>
        <gn-ui-text-area [value]="preview" extraClass="border-0 min-h-[136px]"></gn-ui-text-area>
      </gn-ui-expandable-cell>
    </div>`,
  }),
}

export const Empty: StoryObj<ExpandableCellComponent> = {
  ...Primary,
  args: { ...Primary.args, preview: '' },
}

export const Expanded: StoryObj<ExpandableCellComponent> = {
  ...Primary,
  args: { ...Primary.args, expanded: true },
}
