import { Directive, inject, input, TemplateRef } from '@angular/core'

@Directive({
  selector: 'ng-template[gnUiExpandableCell]',
  standalone: true,
})
export class ExpandableCellDirective {
  label = input('')
  preview = input('')
  template = inject(TemplateRef)
}
