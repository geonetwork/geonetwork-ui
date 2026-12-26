import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { DatasetFeatureCatalog } from '@geonetwork-ui/common/domain/model/record'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { FeatureCatalogListComponent } from '@geonetwork-ui/ui/elements'
import { MockBuilder, MockProvider } from 'ng-mocks'
import { BehaviorSubject } from 'rxjs'
import { RecordFeatureCatalogComponent } from './record-feature-catalog.component'

const CATALOG = { featureTypes: [] } as unknown as DatasetFeatureCatalog

describe('RecordFeatureCatalogComponent', () => {
  let fixture: ComponentFixture<RecordFeatureCatalogComponent>
  let featureCatalog$: BehaviorSubject<DatasetFeatureCatalog | null>

  beforeEach(() => MockBuilder(RecordFeatureCatalogComponent))

  beforeEach(() => {
    featureCatalog$ = new BehaviorSubject<DatasetFeatureCatalog | null>(null)
    TestBed.configureTestingModule({
      providers: [MockProvider(MdViewFacade, { featureCatalog$ })],
    })
    fixture = TestBed.createComponent(RecordFeatureCatalogComponent)
    fixture.detectChanges()
  })

  it('shows a catalog which arrives after the first display', () => {
    featureCatalog$.next(CATALOG)
    fixture.detectChanges()
    expect(
      fixture.debugElement.query(By.directive(FeatureCatalogListComponent))
        .componentInstance.filteredFeatureCatalog
    ).toBe(CATALOG)
  })

  it('stops listening to the store once destroyed', () => {
    fixture.destroy()
    expect(featureCatalog$.observed).toBe(false)
  })
})
