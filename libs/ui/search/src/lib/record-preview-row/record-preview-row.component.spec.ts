import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RecordPreviewRowComponent } from './record-preview-row.component'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'

describe('RecordPreviewDatahubComponent', () => {
  let component: RecordPreviewRowComponent
  let fixture: ComponentFixture<RecordPreviewRowComponent>

  beforeEach(() => {
    fixture = TestBed.createComponent(RecordPreviewRowComponent)
    component = fixture.componentInstance
    component.record = {
      uniqueIdentifier: 'd2f30aa4-867e-40b9-9c37-3cb21f541008',
      title: 'abcd',
      abstract: '<b>abstract</b>',
      landingPage: new URL('http://localhost/abcd.html'),
      overviews: [{ url: new URL('http://localhost/abcd.jpg') }],
      contacts: [
        {
          organization: { name: 'orga' },
          email: 'mail',
          role: 'author',
        },
      ],
    } as CatalogRecord
    component.linkHref = '#record'
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('abstract is stripped', () => {
    expect(component.abstract).toBe('abstract')
  })
  it.each<[string, MouseEventInit, boolean]>([
    ['plain click', { detail: 1 }, true],
    ['keyboard activation', { detail: 0 }, true],
    ['Ctrl-click', { ctrlKey: true }, false],
    ['Cmd-click', { metaKey: true }, false],
    ['Shift-click', { shiftKey: true }, false],
    ['Alt-click', { altKey: true }, false],
    ['non-primary click', { button: 1 }, false],
  ])('handles %s once or leaves it to the browser', (_, options, handled) => {
    const emit = jest.spyOn(component.mdSelect, 'emit')
    const link = fixture.nativeElement.querySelector('a')
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      ...options,
    })
    link.dispatchEvent(click)
    expect(link.getAttribute('href')).toBe('#record')
    expect(emit).toHaveBeenCalledTimes(handled ? 1 : 0)
    expect(click.defaultPrevented).toBe(handled)
  })
})
