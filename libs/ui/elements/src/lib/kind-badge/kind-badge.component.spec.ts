import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideIcons } from '@ng-icons/core'
import { matClose } from '@ng-icons/material-icons/baseline'
import { Component, viewChild, TemplateRef } from '@angular/core'
import { TranslatePipe } from '@ngx-translate/core'
import { KindBadgeComponent } from './kind-badge.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

@Component({
  selector: 'gn-ui-badge',
  template: '<ng-content></ng-content>',
})
class MockBadgeComponent {}

@Component({
  imports: [KindBadgeComponent],
  template: `<gn-ui-kind-badge kind="service" [contentTemplate]="tpl" />
    <ng-template #tpl let-label
      ><span data-test="label">{{ label }}</span></ng-template
    >`,
})
class TemplateHostComponent {
  tpl = viewChild<TemplateRef<unknown>>('tpl')
}

describe('KindBadgeComponent', () => {
  let component: KindBadgeComponent
  let fixture: ComponentFixture<KindBadgeComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideIcons({ matClose }), provideI18n()],
      imports: [MockBadgeComponent],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(KindBadgeComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('gives the label of the kind to its content template', () => {
    const transform = jest
      .spyOn(TranslatePipe.prototype, 'transform')
      .mockImplementation((key: string) => key)
    const host = TestBed.createComponent(TemplateHostComponent)
    host.detectChanges()
    host.detectChanges()
    expect(
      host.nativeElement.querySelector('[data-test="label"]').textContent
    ).toBe('record.kind.service')
    transform.mockRestore()
  })

  it('shows the reference dataset state only for flagged datasets', () => {
    component.kind = 'dataset'
    expect(component.displayKind).toBe('dataset')
    component.isReference = true
    expect(component.displayKind).toBe('referenceDataset')
    expect(component.iconKind).toBe('iconoirBadgeCheck')
    component.kind = 'service'
    expect(component.displayKind).toBe('service')
  })
})
