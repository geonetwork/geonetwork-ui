import { ComponentFixture, TestBed } from '@angular/core/testing'

import { ImageOverlayPreviewComponent } from './image-overlay-preview.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('ImageOverlayPreviewComponent', () => {
  let component: ImageOverlayPreviewComponent
  let fixture: ComponentFixture<ImageOverlayPreviewComponent>

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideI18n()],
      imports: [ImageOverlayPreviewComponent],
    })
    fixture = TestBed.createComponent(ImageOverlayPreviewComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
})
