import { ComponentFixture, TestBed } from '@angular/core/testing'

import { SpinningLoaderComponent } from './spinning-loader.component'

describe('SpinningLoaderComponent', () => {
  let component: SpinningLoaderComponent
  let fixture: ComponentFixture<SpinningLoaderComponent>

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SpinningLoaderComponent],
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
  it('has a size, otherwise nothing is displayed', () => {
    const svg = fixture.nativeElement.querySelector('svg')
    expect([...svg.classList]).toEqual(expect.arrayContaining(['h-8', 'w-8']))
  })
})
