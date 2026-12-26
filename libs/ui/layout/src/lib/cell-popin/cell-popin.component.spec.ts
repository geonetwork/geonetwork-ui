import { ChangeDetectionStrategy, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { CellPopinComponent } from './cell-popin.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

@Component({
  template: `<gn-ui-cell-popin #popin>
    <button cellContent data-test="open" (click)="popin.openOverlay()">
      open
    </button>
    <button cellContent data-test="close" (click)="popin.closeOverlay()">
      close
    </button>
    <p popinContent>all the values</p>
  </gn-ui-cell-popin>`,
  imports: [CellPopinComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {}

describe('CellPopinComponent', () => {
  let component: CellPopinComponent
  let fixture: ComponentFixture<CellPopinComponent>
  let overlayContainer: OverlayContainer

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CellPopinComponent],
      providers: [provideI18n()],
    }).compileComponents()

    fixture = TestBed.createComponent(CellPopinComponent)
    component = fixture.componentInstance

    fixture.detectChanges()
  })

  it('should create with default state', () => {
    expect(component).toBeTruthy()
    expect(component.isOpen).toBe(false)
  })

  it('should toggle overlay open and closed', () => {
    component.openOverlay()
    expect(component.isOpen).toBe(true)

    component.closeOverlay()
    expect(component.isOpen).toBe(false)
  })

  describe('when opened by the component which contains it', () => {
    let hostFixture: ComponentFixture<HostComponent>
    const getContent = () =>
      document.querySelector('[data-cy="cell-popin-content"]')

    beforeEach(() => {
      hostFixture = TestBed.createComponent(HostComponent)
      hostFixture.detectChanges()
      hostFixture.nativeElement.querySelector('[data-test="open"]').click()
      hostFixture.detectChanges()
    })

    it('shows the content', () => {
      expect(getContent()?.textContent).toContain('all the values')
    })

    it('hides the content once closed', () => {
      hostFixture.nativeElement.querySelector('[data-test="close"]').click()
      hostFixture.detectChanges()
      expect(getContent()).toBeNull()
    })
  })
})
