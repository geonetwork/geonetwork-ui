import {
  ElementRef,
  AfterViewInit,
  Component,
  Input,
  Output,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core'
import { Subject } from 'rxjs'
import { distinctUntilChanged } from 'rxjs/operators'
import { CommonModule } from '@angular/common'

@Component({
  selector: 'gn-ui-text-area',
  templateUrl: './text-area.component.html',
  styleUrls: ['./text-area.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
})
export class TextAreaComponent implements AfterViewInit {
  @Input() value = ''
  @Input() disabled = false
  @Input() extraClass = ''
  @Input() placeholder = ''
  @Input() required = false

  rawChange = new Subject<string>()
  @Output() valueChange = this.rawChange.pipe(distinctUntilChanged())

  @ViewChild('input') input: ElementRef<HTMLTextAreaElement>

  ngAfterViewInit() {
    this.checkRequired(this.input.nativeElement.value)
  }

  checkRequired(value: string) {
    this.input.nativeElement.classList.toggle(
      'invalid',
      this.required && value === ''
    )
  }

  handleChange($event: Event) {
    const { value } = $event.target as HTMLTextAreaElement
    this.checkRequired(value)
    this.rawChange.next(value)
  }
}
