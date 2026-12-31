import { ComponentFixture, TestBed } from '@angular/core/testing'
import { provideTranslateService } from '@ngx-translate/core'

import { StacItemsResultGridComponent } from './stac-items-result-grid.component'

describe('StacItemsResultGridComponent', () => {
  let component: StacItemsResultGridComponent
  let fixture: ComponentFixture<StacItemsResultGridComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StacItemsResultGridComponent],
      providers: [provideTranslateService({ lang: 'fr' })],
    }).compileComponents()

    fixture = TestBed.createComponent(StacItemsResultGridComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  it('renders only the item date in UTC', () => {
    fixture.componentRef.setInput('items', [
      {
        id: 'item-1',
        type: 'Feature',
        geometry: null,
        links: [],
        properties: { datetime: '2025-05-11T00:30:00+02:00' },
      },
    ])
    fixture.detectChanges()

    const date = fixture.nativeElement.querySelector(
      '[data-test="stac-item-date"]'
    )
    expect(date.textContent.trim()).toBe('10/05/2025')
  })
})
