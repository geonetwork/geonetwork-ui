import { TestBed } from '@angular/core/testing'
import { provideHttpClient } from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import { firstValueFrom } from 'rxjs'
import { Gn4SettingsService } from './gn4-settings.service'

const SETTINGS = {
  'system/users/identicon': 'gravatar:mp',
  'system/harvester/enableEditing': false,
  'system/userFeedback/enable': true,
  'system/platform/version': '4.4.13',
}

describe('Gn4SettingsService', () => {
  let service: Gn4SettingsService
  let http: HttpTestingController
  const isSettings = (req) => req.url.endsWith('/site/settings')

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
    service = TestBed.inject(Gn4SettingsService)
    http = TestBed.inject(HttpTestingController)
  })
  afterEach(() => http.verify())

  it('does not send any request until a setting is needed', () => {
    http.expectNone(isSettings)
  })

  it('reads all settings in a single request', async () => {
    const values = Promise.all([
      firstValueFrom(service.identicon$),
      firstValueFrom(service.allowEditHarvested$),
      firstValueFrom(service.allowFeedbacks$),
      firstValueFrom(service.apiVersion$),
    ])
    const request = http.expectOne(isSettings)
    expect(request.request.params.getAll('key')).toEqual(Object.keys(SETTINGS))
    request.flush(SETTINGS)
    expect(await values).toEqual(['gravatar:mp', false, true, '4.4.13'])
  })

  it('does not send the request again for later subscribers', async () => {
    const first = firstValueFrom(service.identicon$)
    http.expectOne(isSettings).flush(SETTINGS)
    await first
    expect(await firstValueFrom(service.identicon$)).toBe('gravatar:mp')
  })

  it('sends the request again after an error', async () => {
    const failed = firstValueFrom(service.apiVersion$)
    http
      .expectOne(isSettings)
      .flush(null, { status: 500, statusText: 'Server error' })
    await expect(failed).rejects.toBeTruthy()

    const retried = firstValueFrom(service.apiVersion$)
    http.expectOne(isSettings).flush(SETTINGS)
    expect(await retried).toBe('4.4.13')
  })
})
