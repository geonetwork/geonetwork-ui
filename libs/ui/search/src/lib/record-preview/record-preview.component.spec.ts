import { ComponentFixture, TestBed } from '@angular/core/testing'
import { RecordPreviewComponent } from './record-preview.component'

describe('RecordResultsComponent', () => {
  let component: RecordPreviewComponent
  let fixture: ComponentFixture<RecordPreviewComponent>
  let event

  beforeEach(() => {
    fixture = TestBed.createComponent(RecordPreviewComponent)
    component = fixture.componentInstance
    event = component['mdSelect']
    jest.resetAllMocks()
    jest.spyOn(event, 'emit')
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })
  it('emits and handles an ordinary click', () => {
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    fixture.nativeElement.dispatchEvent(click)

    expect(event.emit).toHaveBeenCalledTimes(1)
    expect(click.defaultPrevented).toBe(true)
  })

  it.each<MouseEventInit>([
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
  ])('does not intercept click options %j', (options) => {
    const click = new MouseEvent('click', {
      ...options,
      bubbles: true,
      cancelable: true,
    })
    fixture.nativeElement.dispatchEvent(click)

    expect(event.emit).not.toHaveBeenCalled()
    expect(click.defaultPrevented).toBe(false)
  })
})
