import { TestBed } from '@angular/core/testing'
import { Meta, Title } from '@angular/platform-browser'
import { provideRouter, TitleStrategy } from '@angular/router'
import { RouterTestingHarness } from '@angular/router/testing'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { RecordPageComponent } from './record-page.component'
import { MockBuilder, MockProvider, NG_MOCKS_ROOT_PROVIDERS } from 'ng-mocks'
import { SAMPLE_RECORD } from '@geonetwork-ui/common/fixtures'
import { provideTranslateTestingService } from '@geonetwork-ui/util/i18n/test-translate-loader'
import { TranslateService } from '@ngx-translate/core'
import { BehaviorSubject, of } from 'rxjs'
import { DatahubTemplatePageTitleStrategy } from '../../router/datahub-page-title-strategy.service'
import { TitleService } from '../../router/datahub-title.service'

describe('RecordPageComponent', () => {
  let component: RecordPageComponent
  let harness: RouterTestingHarness
  let metadata$: BehaviorSubject<typeof SAMPLE_RECORD>
  let error$: BehaviorSubject<{ notFound?: boolean; otherError?: string }>

  beforeEach(() =>
    MockBuilder(RecordPageComponent).keep(NG_MOCKS_ROOT_PROVIDERS)
  )

  beforeEach(async () => {
    metadata$ = new BehaviorSubject(SAMPLE_RECORD)
    error$ = new BehaviorSubject(null)
    await TestBed.configureTestingModule({
      providers: [
        MockProvider(MdViewFacade, {
          metadata$,
          error$,
        }),
        MockProvider(PlatformServiceInterface, {
          translateKey: () => of(null),
        }),
        provideRouter([
          {
            path: 'reuse/:metadataUuid',
            component: RecordPageComponent,
            title: 'entityTitle',
          },
        ]),
        { provide: TitleStrategy, useClass: DatahubTemplatePageTitleStrategy },
        provideTranslateTestingService({
          en: { 'datahub.pageTitle.recordNotFound': 'Record not found' },
          fr: { 'datahub.pageTitle.recordNotFound': 'Ressource introuvable' },
        }),
      ],
    }).compileComponents()
  })

  beforeEach(async () => {
    harness = await RouterTestingHarness.create()
    component = await harness.navigateByUrl('/reuse/first', RecordPageComponent)
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('has id="record-page" at root for related records scroll', () => {
    expect(harness.routeNativeElement.children[0].id).toBe('record-page')
  })
  it('should set the page title', () => {
    const titleService = TestBed.inject(TitleService)

    jest.spyOn(titleService, 'setTitle')
    metadata$.next(SAMPLE_RECORD)

    expect(titleService.setTitle).toHaveBeenCalledWith(SAMPLE_RECORD.title)
  })
  it('sets a translated tab title on a 404 and restores the next record title', async () => {
    TestBed.inject(TranslateService).use('fr')
    const title = TestBed.inject(Title)

    await harness.navigateByUrl('/reuse/missing', RecordPageComponent)
    metadata$.next({ ...SAMPLE_RECORD, title: '' })
    error$.next({ notFound: true })
    expect(title.getTitle()).toBe('Ressource introuvable | Datahub')

    await harness.navigateByUrl('/reuse/existing', RecordPageComponent)
    error$.next(null)
    metadata$.next(SAMPLE_RECORD)
    expect(title.getTitle()).toBe(`${SAMPLE_RECORD.title} | Datahub`)
  })
  describe('robots meta tag', () => {
    let meta: Meta
    beforeEach(() => {
      meta = TestBed.inject(Meta)
      jest.spyOn(meta, 'updateTag')
      jest.spyOn(meta, 'removeTag')
    })
    it('adds noindex when the record is not found', () => {
      error$.next({ notFound: true })
      expect(meta.updateTag).toHaveBeenCalledWith({
        name: 'robots',
        content: 'noindex',
      })
    })
    it('removes the tag on destroy', () => {
      harness.fixture.destroy()
      expect(meta.removeTag).toHaveBeenCalledWith('name="robots"')
    })
  })
})
