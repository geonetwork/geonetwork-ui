import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RecordPreviewFeedComponent } from './record-preview-feed.component'
import { NO_ERRORS_SCHEMA } from '@angular/core'
import { TranslateDirective, TranslatePipe } from '@ngx-translate/core'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { someOrganizationsFixture } from '@geonetwork-ui/common/fixtures'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('RecordPreviewFeedComponent', () => {
  let component: RecordPreviewFeedComponent
  let fixture: ComponentFixture<RecordPreviewFeedComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TranslateDirective, TranslatePipe],
      providers: [provideI18n()],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents()

    fixture = TestBed.createComponent(RecordPreviewFeedComponent)
    component = fixture.componentInstance
    component.record = {
      uniqueIdentifier: 'd2f30aa4-867e-40b9-9c37-3cb21f541008',
      title: 'abcd',
      abstract: '<b>abstract</b>',
      landingPage: new URL('http://localhost/abcd.html'),
      overviews: [{ url: new URL('http://localhost/abcd.jpg') }],
      ownerOrganization: someOrganizationsFixture()[0],
      contacts: [],
    } as CatalogRecord
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('abstract is stripped', () => {
    expect(component.abstract).toBe('abstract')
  })
  it('keeps the favorite control out of the record link', () => {
    fixture.componentRef.setInput('linkHref', '/dataset/abcd')
    fixture.detectChanges()
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-test="recordLink"]'
    )
    expect(link.getAttribute('href')).toBe('/dataset/abcd')
    expect(link.textContent.trim()).toBe('abcd')
    expect(link.children.length).toBe(1)
    expect(fixture.nativeElement.querySelectorAll('a').length).toBe(1)
  })
  it('does not put the abstract blocks in a paragraph', () => {
    expect(
      fixture.nativeElement.querySelector('p gn-ui-markdown-parser')
    ).toBeNull()
  })
  it('gives a text alternative to the download and map icons', () => {
    const transform = jest
      .spyOn(TranslatePipe.prototype, 'transform')
      .mockImplementation((key: string) => key)
    fixture.componentRef.setInput('record', {
      ...component.record,
      extras: { hasDownloads: true, hasMaps: true },
    })
    fixture.detectChanges()
    const icons = Array.from(
      fixture.nativeElement.querySelectorAll('ng-icon[role=img]')
    ).map((icon: HTMLElement) => icon.getAttribute('aria-label'))
    expect(icons).toEqual(['record.action.download', 'record.action.view'])
    transform.mockRestore()
  })
})
