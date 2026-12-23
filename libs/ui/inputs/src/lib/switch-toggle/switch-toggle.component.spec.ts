import { ComponentFixture, TestBed } from '@angular/core/testing'

import { SwitchToggleComponent } from './switch-toggle.component'
import { MatButtonToggleModule } from '@angular/material/button-toggle'
import { CommonModule } from '@angular/common'

describe('SwitchToggleComponent', () => {
  let component: SwitchToggleComponent
  let fixture: ComponentFixture<SwitchToggleComponent>

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [],
      imports: [MatButtonToggleModule, SwitchToggleComponent, CommonModule],
    })
    fixture = TestBed.createComponent(SwitchToggleComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('unchecks the other options on change', () => {
    component.options = [
      { label: 'a', checked: true },
      { label: 'b', checked: false },
    ]
    component.onChange(component.options[1])
    expect(component.options.map((option) => option.checked)).toEqual([
      false,
      true,
    ])
  })
})
