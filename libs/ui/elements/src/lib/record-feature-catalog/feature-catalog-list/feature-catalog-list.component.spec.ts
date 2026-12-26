import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FeatureCatalogListComponent } from './feature-catalog-list.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('FeatureCatalogListComponent', () => {
  let component: FeatureCatalogListComponent
  let fixture: ComponentFixture<FeatureCatalogListComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
    }).compileComponents()

    fixture = TestBed.createComponent(FeatureCatalogListComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('#getColumnsDefinition', () => {
    it('returns the right base column definition', () => {
      const attributes = [
        {
          code: 'OBJECTID',
          name: 'OBJECTID',
          description: 'Object identifier',
          type: 'OID',
        },
      ]
      expect(
        component.getColumnsDefinition(attributes).map((c) => c.key)
      ).toStrictEqual(['type', 'name', 'description'])
    })

    it('returns the right column definition with "values" column', () => {
      const attributesWithValues = [
        {
          code: 'OBJECTID',
          name: 'OBJECTID',
          description: 'Object identifier',
          type: 'OID',
          values: [{ value: 'Code', label: 'The Label' }],
        },
      ]
      expect(
        component.getColumnsDefinition(attributesWithValues).map((c) => c.key)
      ).toStrictEqual(['type', 'name', 'description', 'values'])
    })
  })

  describe('#getGridTemplateColumns', () => {
    it('returns the right base grid template', () => {
      const attributes = [
        {
          code: 'OBJECTID',
          name: 'OBJECTID',
          description: 'Object identifier',
          type: 'OID',
        },
      ]
      expect(component.getGridTemplateColumns(attributes)).toBe(
        '25% 40% minmax(0px, 1fr)'
      )
    })
    it('returns the right grid template with "values" column', () => {
      const attributesWithValues = [
        {
          code: 'OBJECTID',
          name: 'OBJECTID',
          description: 'Object identifier',
          type: 'OID',
          values: [{ value: 'Code', label: 'The Label' }],
        },
      ]
      expect(component.getGridTemplateColumns(attributesWithValues)).toBe(
        '25% 40% minmax(0px, 1fr) 73px'
      )
    })
  })

  describe('table semantics', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('filteredFeatureCatalog', {
        featureTypes: [
          {
            name: 'Roads',
            definition: 'Road segments',
            attributes: [
              { name: 'ID', code: 'id', type: 'integer', description: 'Id' },
              { name: 'NAME', code: 'name', type: 'text', description: 'Name' },
            ],
          },
        ],
      })
      fixture.detectChanges()
    })
    it('exposes each feature type as a table of rows, headers and cells', () => {
      const table: HTMLElement =
        fixture.nativeElement.querySelector('[role="table"]')
      expect(table.getAttribute('aria-label')).toBe('Roads')
      const rows = Array.from(table.querySelectorAll(':scope > [role="row"]'))
      expect(rows.length).toBe(3)
      const headers = rows[0].querySelectorAll(':scope > [role="columnheader"]')
      expect(headers.length).toBe(3)
      for (const row of rows.slice(1)) {
        expect(row.querySelectorAll(':scope > [role="cell"]').length).toBe(3)
      }
    })
  })
})
