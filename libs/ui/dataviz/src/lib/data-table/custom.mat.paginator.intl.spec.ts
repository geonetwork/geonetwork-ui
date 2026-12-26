import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideI18n } from '@geonetwork-ui/util/i18n'
import { TranslateService } from '@ngx-translate/core'
import { CustomMatPaginatorIntl } from './custom.mat.paginator.intl'

describe('CustomMatPaginatorIntl', () => {
  let injector: EnvironmentInjector
  let changes: jest.Mock

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideI18n()] })
    injector = createEnvironmentInjector(
      [CustomMatPaginatorIntl],
      TestBed.inject(EnvironmentInjector)
    )
    changes = jest.fn()
    injector.get(CustomMatPaginatorIntl).changes.subscribe(changes)
  })

  const changeLanguage = () => {
    const translate = TestBed.inject(TranslateService)
    translate.setTranslation('fr', { a: 'b' })
    translate.use('fr')
  }

  it('updates the labels when the language changes', () => {
    changeLanguage()
    expect(changes).toHaveBeenCalled()
  })

  it('stops listening to the language once destroyed', () => {
    injector.destroy()
    changeLanguage()
    expect(changes).not.toHaveBeenCalled()
  })
})
