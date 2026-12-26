import { ComponentFixture, TestBed } from '@angular/core/testing'

import { StarToggleComponent } from './star-toggle.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('StarToggleComponent', () => {
  let component: StarToggleComponent
  let fixture: ComponentFixture<StarToggleComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideI18n()],
      imports: [StarToggleComponent],
    }).compileComponents()

    fixture = TestBed.createComponent(StarToggleComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('overlay animation', () => {
    const getOverlay = () =>
      fixture.nativeElement.querySelector('.star-toggle-overlay')
    const click = () => {
      fixture.nativeElement.querySelector('button').click()
      fixture.detectChanges()
    }

    it('is not rendered until the star is toggled on', () => {
      expect(getOverlay()).toBeNull()
      click()
      expect(getOverlay()).not.toBeNull()
    })
    it('is rendered again each time the star is toggled on', () => {
      click()
      const first = getOverlay()
      click()
      expect(getOverlay()).toBeNull()
      click()
      expect(getOverlay()).not.toBeNull()
      expect(getOverlay()).not.toBe(first)
    })
  })
})
