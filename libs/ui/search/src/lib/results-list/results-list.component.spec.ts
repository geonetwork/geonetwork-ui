import { ComponentFixture, TestBed } from '@angular/core/testing'

import { ResultsListComponent } from './results-list.component'
import { NO_ERRORS_SCHEMA } from '@angular/core'
import { datasetRecordsFixture } from '@geonetwork-ui/common/fixtures'

describe('ResultsListComponent', () => {
  let component: ResultsListComponent
  let fixture: ComponentFixture<ResultsListComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResultsListComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(ResultsListComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('exposes the results as a list', () => {
    fixture.componentRef.setInput('records', datasetRecordsFixture())
    fixture.componentRef.setInput('recordUrlGetter', () => '')
    fixture.detectChanges()
    const list: HTMLElement =
      fixture.nativeElement.querySelector('[role="list"]')
    expect(list.querySelectorAll(':scope > [role="listitem"]').length).toBe(
      datasetRecordsFixture().length
    )
  })
})
