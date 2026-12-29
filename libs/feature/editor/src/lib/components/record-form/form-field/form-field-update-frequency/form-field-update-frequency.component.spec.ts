import { provideZonelessChangeDetection } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { DropdownSelectorComponent } from '@geonetwork-ui/ui/inputs'
import { FormFieldUpdateFrequencyComponent } from './form-field-update-frequency.component'
import { provideTranslateService } from '@ngx-translate/core'

describe('FormFieldUpdateFrequencyComponent', () => {
  let component: FormFieldUpdateFrequencyComponent
  let fixture: ComponentFixture<FormFieldUpdateFrequencyComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideTranslateService()],
    }).compileComponents()

    fixture = TestBed.createComponent(FormFieldUpdateFrequencyComponent)
    component = fixture.componentInstance
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('when the initial value is an UpdateFrequencyCustom', () => {
    beforeEach(async () => {
      component.value = {
        updatedTimes: 3,
        per: 'week',
      }
      fixture.detectChanges()
      await component.ngOnInit()
    })

    it('should offer a set of initial choices', () => {
      expect(component['choices']).toHaveLength(13)
      expect(component['choices']).toContainEqual({
        label: 'domain.record.updateFrequency.week',
        value: 'week.3',
      })
    })

    it('should be recognized as planned', () => {
      expect(component.planned).toBeTruthy()
    })

    it('should add the custom frequency to the dropdown choices', () => {
      expect(component['choices']).toContainEqual({
        value: 'week.3',
        label: 'domain.record.updateFrequency.week',
      })
    })

    it('should parse and emit the updatedTimes and per values on new selection', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.onSelectFrequencyValue('day.1')
      expect(spy).toHaveBeenCalledWith({
        updatedTimes: 1,
        per: 'day',
      })
    })

    it('should emit notPlanned on toggle', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.onPlannedToggled()
      expect(spy).toHaveBeenCalledWith('notPlanned')
    })
  })

  describe('when the initial value is an UpdateFrequencyCode', () => {
    beforeEach(() => {
      component.value = 'notPlanned'
      fixture.detectChanges()
    })

    it('should be recognized as not planned', () => {
      expect(component.planned).toBeFalsy()
    })

    it('should emit once per day on toggle', () => {
      const spy = jest.spyOn(component.valueChange, 'emit')
      component.onPlannedToggled()
      expect(spy).toHaveBeenCalledWith('continual')
    })
  })

  describe('without zone.js', () => {
    beforeEach(async () => {
      TestBed.resetTestingModule().configureTestingModule({
        providers: [
          provideTranslateService(),
          provideZonelessChangeDetection(),
        ],
      })
      fixture = TestBed.createComponent(FormFieldUpdateFrequencyComponent)
      fixture.componentRef.setInput('value', { updatedTimes: 3, per: 'week' })
      await fixture.whenStable()
      await new Promise((resolve) => setTimeout(resolve))
      await fixture.whenStable()
    })

    it('should display the choices once they are loaded', () => {
      const dropdown = fixture.debugElement.query(
        By.directive(DropdownSelectorComponent)
      ).componentInstance as DropdownSelectorComponent
      expect(dropdown.choices).toContainEqual({
        value: 'week.3',
        label: 'domain.record.updateFrequency.week',
      })
    })
  })
})
