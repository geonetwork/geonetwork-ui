import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
} from '@angular/core'
import { MatDialog } from '@angular/material/dialog'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular'
import { ConfirmationDialogComponent } from './confirmation-dialog.component'

@Component({
  selector: 'gn-ui-launcher',
  template: `
    <gn-ui-button (buttonClick)="launch()">Open</gn-ui-button>
    @if (confirmed === undefined) {
      <span>Waiting for a result</span>
    } @else if (confirmed) {
      <span>Confirmed</span>
    } @else {
      <span>Canceled</span>
    }
  `,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class LaunchDialogComponent {
  private _dialog = inject(MatDialog)

  @Input() title = ''
  @Input() message = ''
  @Input() confirmText = ''
  @Input() cancelText = ''

  confirmed: boolean

  launch(): void {
    const dialogRef = this._dialog.open(ConfirmationDialogComponent, {
      data: {
        title: this.title,
        message: this.message,
        confirmText: this.confirmText,
        cancelText: this.cancelText,
      },
    })

    dialogRef.afterClosed().subscribe((confirmed) => {
      this.confirmed = confirmed
    })
  }
}

export default {
  title: 'Elements/ConfirmationDialogComponent',
  component: LaunchDialogComponent,
  decorators: [
    moduleMetadata({
      imports: [ConfirmationDialogComponent],
    }),
  ],
} as Meta

export const Primary: StoryObj<LaunchDialogComponent> = {
  args: {
    title: 'Some title',
    message: 'Some message to confirm',
    confirmText: 'OK',
    cancelText: 'KO',
  },
}
