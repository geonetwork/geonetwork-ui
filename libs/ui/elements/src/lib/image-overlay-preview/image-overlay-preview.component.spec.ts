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

  describe('lightbox', () => {
    const lightbox = (): HTMLElement =>
      document.querySelector('.cdk-overlay-container [role="dialog"]')
    beforeEach(() => {
      fixture.componentRef.setInput('imageUrl', 'http://my.image/thumb.png')
      fixture.detectChanges()
      component.openLightbox()
      fixture.detectChanges()
    })
    afterEach(() => component.closeLightbox())

    it('opens as a modal dialog with a close button', () => {
      expect(lightbox().getAttribute('aria-modal')).toBe('true')
      expect(lightbox().hasAttribute('aria-label')).toBe(true)
      expect(
        lightbox().querySelector('[data-test="lightbox-close"]')
      ).toBeTruthy()
    })
    it('closes when the image is clicked', () => {
      lightbox()
        .querySelector<HTMLElement>('[data-test="lightbox-image"]')
        .click()
      expect(lightbox()).toBeNull()
    })
    it('closes with Escape', () => {
      lightbox().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
      expect(lightbox()).toBeNull()
    })
  })
})
