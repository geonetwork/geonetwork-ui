import { ComponentFixture, TestBed } from '@angular/core/testing'

import { NotificationComponent } from './notification.component'
import { provideI18n } from '@geonetwork-ui/util/i18n'

describe('NotificationComponent', () => {
  let component: NotificationComponent
  let fixture: ComponentFixture<NotificationComponent>

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideI18n()],
      imports: [NotificationComponent],
    })
    fixture = TestBed.createComponent(NotificationComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  describe('live region', () => {
    const region = (): HTMLElement => fixture.nativeElement.firstElementChild
    it('announces errors and warnings at once, with their text', () => {
      for (const type of ['error', 'warning']) {
        fixture.componentRef.setInput('type', type)
        fixture.componentRef.setInput('title', 'Oops')
        fixture.detectChanges()
        expect(region().getAttribute('role')).toBe('alert')
        expect(region().textContent).toContain('Oops')
      }
    })
    it('announces the other messages politely', () => {
      for (const type of ['success', 'info']) {
        fixture.componentRef.setInput('type', type)
        fixture.detectChanges()
        expect(region().getAttribute('role')).toBe('status')
      }
    })
  })
})
