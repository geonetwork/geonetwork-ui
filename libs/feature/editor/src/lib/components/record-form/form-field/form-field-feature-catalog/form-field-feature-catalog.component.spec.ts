import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { MatDialog } from '@angular/material/dialog'
import { of } from 'rxjs'
import {
  DatasetFeatureAttribute,
  DatasetFeatureType,
} from '@geonetwork-ui/common/domain/model/record'
import { provideTranslateTestingService } from '@geonetwork-ui/util/i18n/test-translate-loader'
import { FormFieldFeatureCatalogComponent } from './form-field-feature-catalog.component'

class MatDialogMock {
  confirmed = true
  open = jest.fn(() => ({ afterClosed: () => of(this.confirmed) }))
}

const createFeatureTypes = (): DatasetFeatureType[] => [
  { name: 'roads', description: 'All roads', attributes: [] },
  { name: 'rivers', description: 'All rivers', attributes: [] },
]

describe('FormFieldFeatureCatalogComponent', () => {
  let component: FormFieldFeatureCatalogComponent
  let fixture: ComponentFixture<FormFieldFeatureCatalogComponent>
  let dialog: MatDialogMock
  let emitted: DatasetFeatureType[][]

  const query = (dataTest: string) =>
    fixture.debugElement.query(By.css(`[data-test="${dataTest}"]`))

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormFieldFeatureCatalogComponent],
      providers: [
        provideTranslateTestingService({
          en: { 'editor.record.form.featureCatalog.name': 'Table title' },
        }),
        { provide: MatDialog, useClass: MatDialogMock },
      ],
    }).compileComponents()

    dialog = TestBed.inject(MatDialog) as unknown as MatDialogMock
    fixture = TestBed.createComponent(FormFieldFeatureCatalogComponent)
    component = fixture.componentInstance
    emitted = []
    component.valueChange.subscribe((value) => emitted.push(value))
  })

  describe('without feature catalog', () => {
    beforeEach(() => {
      component.value = undefined
      fixture.detectChanges()
    })

    it('shows the create button only', () => {
      expect(query('feature-catalog-create')).toBeTruthy()
      expect(query('feature-catalog-table')).toBeFalsy()
    })

    it('creates an empty feature type', () => {
      query('feature-catalog-create').triggerEventHandler('buttonClick')
      expect(emitted).toEqual([[{ name: '', description: '', attributes: [] }]])
    })
  })

  describe('with feature types', () => {
    beforeEach(() => {
      component.value = createFeatureTypes()
      fixture.detectChanges()
    })

    it('shows the first feature type', () => {
      expect(query('feature-catalog-create')).toBeFalsy()
      expect(query('feature-catalog-name').componentInstance.value()).toBe(
        'roads'
      )
      expect(query('feature-catalog-description').componentInstance.value).toBe(
        'All roads'
      )
    })

    it('updates the name of the first feature type only', () => {
      query('feature-catalog-name').triggerEventHandler('valueChange', 'paths')
      expect(emitted).toEqual([
        [
          { name: 'paths', description: 'All roads', attributes: [] },
          createFeatureTypes()[1],
        ],
      ])
    })

    it('updates the description of the first feature type only', () => {
      query('feature-catalog-description').triggerEventHandler(
        'valueChange',
        'Some paths'
      )
      expect(emitted).toEqual([
        [
          { name: 'roads', description: 'Some paths', attributes: [] },
          createFeatureTypes()[1],
        ],
      ])
    })

    it('deletes all feature types once confirmed', () => {
      query('feature-catalog-delete').triggerEventHandler('buttonClick')
      expect(dialog.open).toHaveBeenCalled()
      expect(emitted).toEqual([[]])
    })

    it('keeps the feature types if deletion is cancelled', () => {
      dialog.confirmed = false
      query('feature-catalog-delete').triggerEventHandler('buttonClick')
      expect(emitted).toEqual([])
    })

    it('shows no attribute rows', () => {
      expect(
        query('feature-catalog-attributes').nativeElement.children.length
      ).toBe(0)
    })

    it('adds an empty attribute', () => {
      query('feature-catalog-add-attribute').triggerEventHandler('buttonClick')
      expect(emitted).toEqual([
        [
          {
            name: 'roads',
            description: 'All roads',
            attributes: [{ name: '' }],
          },
          createFeatureTypes()[1],
        ],
      ])
    })
  })

  describe('with attributes', () => {
    const createAttributes = (): DatasetFeatureAttribute[] => [
      {
        name: 'id',
        description: 'Unique identifier',
        type: 'INTEGER',
        code: 'ID',
        values: [{ value: '1', label: 'One' }, { value: '2' }, { value: '' }],
      },
      { name: 'label', type: 'TEXT' },
    ]
    const emittedAttributes = () => emitted[0][0].attributes

    beforeEach(() => {
      component.value = [
        { name: 'roads', attributes: createAttributes() },
        createFeatureTypes()[1],
      ]
      fixture.detectChanges()
    })

    const queryAll = (dataTest: string) =>
      fixture.debugElement.queryAll(By.css(`[data-test="${dataTest}"]`))

    it('shows a row per attribute', () => {
      expect(
        queryAll('feature-catalog-attribute-name').map((el) =>
          el.componentInstance.value()
        )
      ).toEqual(['id', 'label'])
      expect(
        queryAll('feature-catalog-attribute-type').map((el) =>
          el.componentInstance.value()
        )
      ).toEqual(['INTEGER', 'TEXT'])
    })

    it('suggests attribute types', () => {
      expect(
        query('feature-catalog-attribute-type').componentInstance.suggestions()
      ).toContain('VARCHAR')
    })

    const expandCell = (dataTest: string, index: number) => {
      queryAll(dataTest)
        [index].query(By.css('[data-test="expandable-cell-preview"]'))
        .triggerEventHandler('buttonClick')
      fixture.detectChanges()
    }
    const expandedStates = (dataTest: string) =>
      queryAll(dataTest).map((el) => el.componentInstance.expanded())

    it('shows the listed values as previews', () => {
      expect(
        queryAll('feature-catalog-attribute-values').map((el) =>
          el.componentInstance.preview()
        )
      ).toEqual(['One, 2', ''])
    })

    it('updates the name of an attribute and keeps its other properties', () => {
      queryAll('feature-catalog-attribute-name')[0].triggerEventHandler(
        'valueChange',
        'identifier'
      )
      expect(emittedAttributes()).toEqual([
        { ...createAttributes()[0], name: 'identifier' },
        createAttributes()[1],
      ])
      expect(emitted[0][1]).toEqual(createFeatureTypes()[1])
    })

    it('updates the type of an attribute', () => {
      queryAll('feature-catalog-attribute-type')[1].triggerEventHandler(
        'valueChange',
        'VARCHAR'
      )
      expect(emittedAttributes()).toEqual([
        createAttributes()[0],
        { ...createAttributes()[1], type: 'VARCHAR' },
      ])
    })

    it('shows the descriptions as previews', () => {
      expect(
        queryAll('feature-catalog-attribute-description').map((el) =>
          el.componentInstance.preview()
        )
      ).toEqual(['Unique identifier', ''])
    })

    it('updates the description of an attribute once expanded', () => {
      expandCell('feature-catalog-attribute-description', 1)
      queryAll('feature-catalog-attribute-description')[1]
        .query(By.css('gn-ui-text-area'))
        .triggerEventHandler('valueChange', 'A label')
      expect(emittedAttributes()).toEqual([
        createAttributes()[0],
        { ...createAttributes()[1], description: 'A label' },
      ])
    })

    it('updates the code and label of a listed value once expanded', () => {
      expandCell('feature-catalog-attribute-values', 0)
      queryAll('feature-catalog-attribute-value-code')[1].triggerEventHandler(
        'valueChange',
        'two'
      )
      queryAll('feature-catalog-attribute-value-label')[0].triggerEventHandler(
        'valueChange',
        'Uno'
      )
      expect(emitted[0][0].attributes[0].values).toEqual([
        { value: '1', label: 'One' },
        { value: 'two' },
        { value: '' },
      ])
      expect(emitted[1][0].attributes[0].values).toEqual([
        { value: '1', label: 'Uno' },
        { value: '2' },
        { value: '' },
      ])
    })

    it('appends an empty listed value', () => {
      expandCell('feature-catalog-attribute-values', 1)
      query('feature-catalog-add-value').triggerEventHandler('buttonClick')
      expect(emittedAttributes()).toEqual([
        createAttributes()[0],
        { ...createAttributes()[1], values: [{ value: '' }] },
      ])
    })

    it('replaces the listed values when reordered or removed', () => {
      expandCell('feature-catalog-attribute-values', 0)
      query('feature-catalog-attribute-value-list').triggerEventHandler(
        'itemsOrderChange',
        [{ value: '2' }]
      )
      expect(emittedAttributes()).toEqual([
        { ...createAttributes()[0], values: [{ value: '2' }] },
        createAttributes()[1],
      ])
    })

    it('expands either the description or the values of a row', () => {
      expandCell('feature-catalog-attribute-description', 0)
      expandCell('feature-catalog-attribute-description', 1)
      expandCell('feature-catalog-attribute-values', 0)
      expect(expandedStates('feature-catalog-attribute-description')).toEqual([
        false,
        true,
      ])
      expect(expandedStates('feature-catalog-attribute-values')).toEqual([
        true,
        false,
      ])

      expandCell('feature-catalog-attribute-description', 0)
      expect(expandedStates('feature-catalog-attribute-description')).toEqual([
        true,
        true,
      ])
      expect(expandedStates('feature-catalog-attribute-values')).toEqual([
        false,
        false,
      ])
    })

    it('switches instantly between the description and the values of a row', () => {
      const animatedStates = () => [
        ...queryAll('feature-catalog-attribute-description').map((el) =>
          el.componentInstance.animated()
        ),
        ...queryAll('feature-catalog-attribute-values').map((el) =>
          el.componentInstance.animated()
        ),
      ]
      expandCell('feature-catalog-attribute-description', 0)
      expect(animatedStates()).toEqual([true, true, true, true])

      expandCell('feature-catalog-attribute-values', 0)
      expect(animatedStates()).toEqual([false, true, false, true])

      queryAll('feature-catalog-attribute-values')[0]
        .query(By.css('[data-test="expandable-cell-tab"]'))
        .triggerEventHandler('buttonClick')
      fixture.detectChanges()
      expect(animatedStates()).toEqual([true, true, true, true])
      expect(expandedStates('feature-catalog-attribute-values')).toEqual([
        false,
        false,
      ])
    })

    it('collapses all cells instantly when a drag handle is pressed', () => {
      const animatedStates = () =>
        queryAll('feature-catalog-attribute-values').map((el) =>
          el.componentInstance.animated()
        )
      expandCell('feature-catalog-attribute-values', 0)
      expandCell('feature-catalog-attribute-description', 1)
      query('feature-catalog-attributes').triggerEventHandler('dragHandlePress')
      fixture.detectChanges()
      expect(expandedStates('feature-catalog-attribute-values')).toEqual([
        false,
        false,
      ])
      expect(expandedStates('feature-catalog-attribute-description')).toEqual([
        false,
        false,
      ])
      expect(animatedStates()).toEqual([false, false])

      expandCell('feature-catalog-attribute-values', 0)
      expect(animatedStates()).toEqual([true, false])
    })

    it('collapses all cells when the attributes change order or one is removed', () => {
      expandCell('feature-catalog-attribute-values', 1)
      query('feature-catalog-attributes').triggerEventHandler(
        'itemsOrderChange',
        component.featureType.attributes.slice(1)
      )
      fixture.detectChanges()
      expect(expandedStates('feature-catalog-attribute-values')).toEqual([
        false,
        false,
      ])
    })

    const renderEmittedValue = async () => {
      component.value = emitted[emitted.length - 1]
      fixture.detectChanges()
      await fixture.whenStable()
    }
    const lastInput = (dataTest: string) =>
      queryAll(dataTest).at(-1).nativeElement.querySelector('input')

    it('focuses the name of an added attribute', async () => {
      query('feature-catalog-add-attribute').triggerEventHandler('buttonClick')
      await renderEmittedValue()
      expect(queryAll('feature-catalog-attribute-name').length).toBe(3)
      expect(document.activeElement).toBe(
        lastInput('feature-catalog-attribute-name')
      )
    })

    it('focuses the code of an added listed value', async () => {
      expandCell('feature-catalog-attribute-values', 1)
      query('feature-catalog-add-value').triggerEventHandler('buttonClick')
      await renderEmittedValue()
      expect(document.activeElement).toBe(
        lastInput('feature-catalog-attribute-value-code')
      )
    })

    it('replaces the attributes when reordered or removed', () => {
      const reordered = createAttributes().reverse()
      query('feature-catalog-attributes').triggerEventHandler(
        'itemsOrderChange',
        reordered
      )
      expect(emittedAttributes()).toEqual(reordered)
    })

    it('appends an empty attribute', () => {
      query('feature-catalog-add-attribute').triggerEventHandler('buttonClick')
      expect(emittedAttributes()).toEqual([...createAttributes(), { name: '' }])
    })
  })
})
