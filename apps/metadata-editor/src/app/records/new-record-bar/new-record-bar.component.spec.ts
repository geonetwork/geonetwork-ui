import { Overlay, OverlayContainer } from '@angular/cdk/overlay'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { Router } from '@angular/router'
import { ImportRecordComponent } from '@geonetwork-ui/feature/editor'
import { ButtonComponent } from '@geonetwork-ui/ui/inputs'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { MockBuilder, NG_MOCKS_ROOT_PROVIDERS } from 'ng-mocks'
import { NewRecordBarComponent } from './new-record-bar.component'

describe('NewRecordBarComponent', () => {
  let component: NewRecordBarComponent
  let fixture: ComponentFixture<NewRecordBarComponent>
  let router: Router

  const click = (selector: string) => {
    fixture.debugElement
      .query(By.css(selector))
      .injector.get(ButtonComponent)
      .buttonClick.emit()
    fixture.detectChanges()
  }
  const getOverlay = () =>
    TestBed.inject(OverlayContainer).getContainerElement()

  beforeEach(() =>
    MockBuilder(NewRecordBarComponent)
      .keep(Overlay)
      .keep(NG_MOCKS_ROOT_PROVIDERS)
  )

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideI18n()] })
    router = TestBed.inject(Router)
    router.navigate = jest.fn().mockReturnValue(Promise.resolve(true))
    fixture = TestBed.createComponent(NewRecordBarComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('opens the page which creates a record', () => {
    click('[data-cy="create-record"]')
    expect(router.navigate).toHaveBeenCalledWith(['/create'])
  })

  describe('import menu', () => {
    beforeEach(() => click('[data-test="import-record"]'))

    it('opens on a click', () => {
      expect(component.isImportMenuOpen).toBe(true)
      expect(getOverlay().querySelector('gn-ui-import-record')).toBeTruthy()
    })
    it('closes on a click outside', () => {
      getOverlay().querySelector<HTMLElement>('.cdk-overlay-backdrop').click()
      expect(component.isImportMenuOpen).toBe(false)
      expect(getOverlay().querySelector('gn-ui-import-record')).toBeFalsy()
    })
    it('closes when the import is over', () => {
      fixture.debugElement
        .query(By.directive(ImportRecordComponent))
        .componentInstance.closeImportMenu.emit()
      expect(component.isImportMenuOpen).toBe(false)
      expect(getOverlay().querySelector('gn-ui-import-record')).toBeFalsy()
    })
  })
})
