import { barbieUserFixture } from '@geonetwork-ui/common/fixtures'
import { Meta, StoryObj } from '@storybook/angular'
import { UserAccountButtonComponent } from './user-account-button.component'

export default {
  title: 'Elements/UserAccountButtonComponent',
  component: UserAccountButtonComponent,
  argTypes: {
    logout: { action: 'logout' },
  },
} as Meta<UserAccountButtonComponent>

export const Anonymous: StoryObj<UserAccountButtonComponent> = {
  args: {
    user: null,
    loginUrl: 'https://my.host.org/login',
    showLabel: true,
  },
}

export const Authenticated: StoryObj<UserAccountButtonComponent> = {
  args: {
    user: barbieUserFixture(),
    showLabel: true,
  },
}
