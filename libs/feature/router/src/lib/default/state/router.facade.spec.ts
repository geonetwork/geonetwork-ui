import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { provideRouter, Router } from '@angular/router'
import { provideRouterStore, routerReducer } from '@ngrx/router-store'
import { provideStore } from '@ngrx/store'
import { MockProvider } from 'ng-mocks'
import { ROUTER_STATE_KEY } from '../constants'
import { RouterService } from '../router.service'
import { RouterFacade } from './router.facade'

@Component({ template: '' })
class PageComponent {}

describe('RouterFacade', () => {
  let router: Router
  let facade: RouterFacade

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        RouterFacade,
        MockProvider(RouterService),
        provideStore({ [ROUTER_STATE_KEY]: routerReducer }),
        provideRouterStore({ stateKey: ROUTER_STATE_KEY }),
        provideRouter([
          { path: 'search', component: PageComponent },
          { path: 'dataset/:metadataUuid', component: PageComponent },
          {
            path: 'service/:metadataUuid',
            loadComponent: () => Promise.resolve(PageComponent),
          },
        ]),
      ],
    })
    router = TestBed.inject(Router)
    facade = TestBed.inject(RouterFacade)
  })

  describe('recordUuid$', () => {
    let uuids: (string | null)[]

    beforeEach(() => {
      uuids = []
      facade.recordUuid$.subscribe((uuid) => uuids.push(uuid))
    })

    it('gives the record of the route, even when its page is loaded on demand', async () => {
      await router.navigateByUrl('/search')
      await router.navigateByUrl('/dataset/a')
      await router.navigateByUrl('/service/b')
      expect(uuids).toEqual([null, 'a', 'b'])
    })

    it('gives the record again when coming back from another page', async () => {
      await router.navigateByUrl('/dataset/a')
      await router.navigateByUrl('/search')
      await router.navigateByUrl('/dataset/a')
      expect(uuids).toEqual(['a', null, 'a'])
    })

    it('emits once when only the kind, the params or the fragment change', async () => {
      await router.navigateByUrl('/dataset/a')
      await router.navigateByUrl('/service/a')
      await router.navigateByUrl('/service/a?page=2#downloads')
      expect(uuids).toEqual(['a'])
    })
  })
})
