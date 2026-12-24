import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RecordInternalLinksComponent } from './record-internal-links.component'
import { MockBuilder, ngMocks } from 'ng-mocks'
import { InternalLinkCardComponent } from '@geonetwork-ui/ui/elements'
import { BlockListComponent } from '@geonetwork-ui/ui/layout'
import { datasetRecordsFixture } from '@geonetwork-ui/common/fixtures'

describe('RecordInternalLinksComponent', () => {
  let component: RecordInternalLinksComponent
  let fixture: ComponentFixture<RecordInternalLinksComponent>

  beforeEach(() =>
    MockBuilder(RecordInternalLinksComponent).keep(BlockListComponent)
  )

  beforeEach(async () => {
    fixture = TestBed.createComponent(RecordInternalLinksComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('card titles', () => {
    const levels = () =>
      ngMocks
        .findInstances(InternalLinkCardComponent)
        .map((card) => card.headingLevel)
    beforeEach(() => {
      fixture.componentRef.setInput('records', datasetRecordsFixture())
    })
    it('come right below a section title (h2)', () => {
      fixture.componentRef.setInput('titleIsSectionTitle', true)
      fixture.detectChanges()
      expect(levels()).toEqual([3, 3])
    })
    it('come below a subsection title (h3)', () => {
      fixture.detectChanges()
      expect(levels()).toEqual([4, 4])
    })
  })
})
