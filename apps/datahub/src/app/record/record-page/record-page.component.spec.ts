import { ComponentFixture, TestBed } from '@angular/core/testing'
import { Meta } from '@angular/platform-browser'
import { MdViewFacade } from '@geonetwork-ui/feature/record'
import { RecordPageComponent } from './record-page.component'
import { MockBuilder, MockProvider } from 'ng-mocks'
import { SAMPLE_RECORD } from '@geonetwork-ui/common/fixtures'
import { CatalogRecord } from '@geonetwork-ui/common/domain/model/record'
import { BehaviorSubject, of } from 'rxjs'
import { TitleService } from '../../router/datahub-title.service'
import { PlatformServiceInterface } from '@geonetwork-ui/common/domain/platform.service.interface'
import { ActivatedRoute, Router } from '@angular/router'
import { ApplicationRef, RESPONSE_INIT, TransferState } from '@angular/core'

class MdViewFacadeMock {
  loadFull = jest.fn()
  metadata$ = new BehaviorSubject<Partial<CatalogRecord>>(SAMPLE_RECORD)
  error$ = new BehaviorSubject<{ notFound?: boolean; otherError?: string }>(
    null
  )
}

let transferStateEmpty: boolean
let anonymous: boolean
let navigated: boolean

describe('RecordPageComponent', () => {
  let component: RecordPageComponent
  let fixture: ComponentFixture<RecordPageComponent>
  let facade: MdViewFacadeMock

  beforeEach(() => MockBuilder(RecordPageComponent))

  beforeEach(async () => {
    transferStateEmpty = true
    anonymous = true
    navigated = false
    await TestBed.configureTestingModule({
      providers: [
        MockProvider(MdViewFacade, MdViewFacadeMock, 'useClass'),
        MockProvider(TitleService),
        MockProvider(PlatformServiceInterface, {
          isAnonymous: () => of(anonymous),
        }),
        MockProvider(ActivatedRoute, {
          snapshot: { paramMap: new Map([['metadataUuid', 'abc']]) },
        } as unknown as ActivatedRoute),
        {
          provide: TransferState,
          useFactory: () => ({
            get isEmpty() {
              return transferStateEmpty
            },
          }),
        },
        {
          provide: Router,
          useFactory: () => ({
            get navigated() {
              return navigated
            },
          }),
        },
        // as provided by the server
        { provide: RESPONSE_INIT, useFactory: () => ({}) },
      ],
    }).compileComponents()
  })

  beforeEach(() => {
    facade = TestBed.inject(MdViewFacade) as unknown as MdViewFacadeMock
    fixture = TestBed.createComponent(RecordPageComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('has id="record-page" at root for related records scroll', () => {
    expect(fixture.nativeElement.children[0].id).toBe('record-page')
  })
  it('should set the page title', () => {
    const titleService = TestBed.inject(TitleService)

    jest.spyOn(titleService, 'setTitle')
    facade.metadata$.next({ ...SAMPLE_RECORD })

    expect(titleService.setTitle).toHaveBeenCalledWith(SAMPLE_RECORD.title)
  })
  describe('robots meta tag', () => {
    let meta: Meta
    beforeEach(() => {
      meta = TestBed.inject(Meta)
      jest.spyOn(meta, 'updateTag')
      jest.spyOn(meta, 'removeTag')
    })
    it('adds noindex when the record is not found', () => {
      facade.error$.next({ notFound: true })
      expect(meta.updateTag).toHaveBeenCalledWith({
        name: 'robots',
        content: 'noindex',
      })
    })
    it('answers with a 404 status when the record is not found', () => {
      facade.error$.next({ notFound: true })
      expect(TestBed.inject(RESPONSE_INIT).status).toBe(404)
    })
    it('removes the tag on destroy', () => {
      fixture.destroy()
      expect(meta.removeTag).toHaveBeenCalledWith('name="robots"')
    })
  })
  describe('page rendered by the server', () => {
    beforeEach(() => {
      transferStateEmpty = false
    })
    it('does not load the record again for an anonymous user', async () => {
      fixture = TestBed.createComponent(RecordPageComponent)
      fixture.detectChanges()
      await TestBed.inject(ApplicationRef).whenStable()
      expect(facade.loadFull).not.toHaveBeenCalled()
    })
    it('loads the record again for a logged-in user, once the app is stable', async () => {
      anonymous = false
      fixture = TestBed.createComponent(RecordPageComponent)
      fixture.detectChanges()
      expect(facade.loadFull).not.toHaveBeenCalled()
      await TestBed.inject(ApplicationRef).whenStable()
      expect(facade.loadFull).toHaveBeenCalledWith('abc')
    })
    it('does not load the record again after a navigation in the browser', async () => {
      anonymous = false
      navigated = true
      fixture = TestBed.createComponent(RecordPageComponent)
      fixture.detectChanges()
      await TestBed.inject(ApplicationRef).whenStable()
      expect(facade.loadFull).not.toHaveBeenCalled()
    })
  })
})
