import { ComponentFixture, TestBed } from '@angular/core/testing'

import { SpinningLoaderComponent } from './spinning-loader.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('SpinningLoaderComponent', () => {
  let component: SpinningLoaderComponent
  let fixture: ComponentFixture<SpinningLoaderComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpinningLoaderComponent],
      providers: [provideI18n()],
    }).compileComponents()
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(SpinningLoaderComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('is a status message with a text for screen readers', () => {
    const status = fixture.nativeElement.querySelector('[role=status]')
    expect(status.querySelector('.sr-only')).toBeTruthy()
    expect(status.querySelector('svg').getAttribute('aria-hidden')).toBe('true')
  })
})
