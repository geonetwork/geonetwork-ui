import { ComponentFixture, TestBed } from '@angular/core/testing'
import { DatasetFeatureCatalog } from '@geonetwork-ui/common/domain/model/record'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { SearchFeatureCatalogComponent } from './search-feature-catalog.component'

function createCatalogFixture(): DatasetFeatureCatalog {
  return {
    featureTypes: [
      { name: 'roads', description: 'Main streets', attributes: [] },
      {
        name: 'rivers',
        description: '',
        attributes: [{ name: 'length' }, { name: 'depth' }],
      },
    ],
  } as DatasetFeatureCatalog
}

describe('SearchFeatureCatalogComponent', () => {
  let component: SearchFeatureCatalogComponent
  let fixture: ComponentFixture<SearchFeatureCatalogComponent>
  let emitted: DatasetFeatureCatalog[]

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideI18n()] })
    fixture = TestBed.createComponent(SearchFeatureCatalogComponent)
    component = fixture.componentInstance
    component.featureCatalog = createCatalogFixture()
    emitted = []
    component.filteredFeatureCatalogChange.subscribe((c) => emitted.push(c))
  })

  it('counts the objects and the attributes', () => {
    expect(component.totalObjects).toBe(2)
    expect(component.totalAttributes).toBe(2)
  })

  it('keeps the objects whose name or description matches', () => {
    component.filterAction('river')
    component.filterAction('STREET')
    component.filterAction('nothing')
    component.filterAction('')
    expect(emitted.map((c) => c.featureTypes.map((t) => t.name))).toEqual([
      ['rivers'],
      ['roads'],
      [],
      ['roads', 'rivers'],
    ])
    expect(component.featureCatalog).toEqual(createCatalogFixture())
  })
})
