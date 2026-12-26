import { DebugElement, NO_ERRORS_SCHEMA } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { ResultsHitsNumberComponent } from './results-hits-number.component'
import { provideTranslateTestingService } from '@geonetwork-ui/util/i18n/test-translate-loader'

describe('ResultsHitsNumberComponent', () => {
  let component: ResultsHitsNumberComponent
  let fixture: ComponentFixture<ResultsHitsNumberComponent>
  let de: DebugElement

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideTranslateTestingService({
          en: {
            'results.records.hits.found':
              '{hits, plural, =0{No documents match the specified search.} one{} other{{hits} records found.}}',
            'results.records.hits.empty.help.html':
              "Suggestions: <ul class='list-disc list-inside'><li>Try other words</li><li>Specify fewer words</li></ul>",
          },
        }),
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
  })

  beforeEach(() => {
    fixture = TestBed.createComponent(ResultsHitsNumberComponent)
    component = fixture.componentInstance
    de = fixture.debugElement
    fixture.detectChanges()
  })

  it('should create', () => {
    expect(component).toBeTruthy()
  })

  describe('when loading', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('loading', true)
      fixture.detectChanges()
    })
    it('keeps an empty status region, so that the next count is announced', () => {
      const status = de.query(By.css('[role=status]'))
      expect(status).toBeTruthy()
      expect(status.nativeElement.textContent.trim()).toBe('')
      expect(de.query(By.css('p'))).toBeFalsy()
    })
  })

  describe('when not loading', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('loading', false)
      fixture.detectChanges()
    })
    it('does display', () => {
      expect(de.query(By.css('.w-full'))).toBeTruthy()
    })
    describe('when hits has results', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('hits', 10)
        fixture.detectChanges()
      })
      it('display the hits number', () => {
        const span = de.query(By.css('span[role=status]'))
        expect(span).toBeTruthy()
        expect(span.nativeElement.textContent.trim()).toEqual(
          '10 records found.'
        )
        expect(de.query(By.css('p'))).toBeFalsy()
      })
    })
    describe('when hits has 0 results', () => {
      beforeEach(() => {
        fixture.componentRef.setInput('hits', 0)
        fixture.detectChanges()
      })
      it('display that no record has been found', () => {
        const span = de.query(By.css('span[role=status]'))
        expect(span).toBeTruthy()
        expect(span.nativeElement.textContent.trim()).toEqual(
          'No documents match the specified search.'
        )
      })
      it('display the help', () => {
        const p = de.query(By.css('p'))
        expect(p).toBeTruthy()
        expect(p.nativeElement.innerHTML).toEqual(
          'Suggestions: <ul class="list-disc list-inside"><li>Try other words</li><li>Specify fewer words</li></ul>'
        )
      })
    })
  })
})
