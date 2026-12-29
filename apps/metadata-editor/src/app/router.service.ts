import { Injectable } from '@angular/core'
import { Routes } from '@angular/router'
import { appRoutes } from './app.routes'
import { RouterService } from '@geonetwork-ui/feature/router'
import { getGlobalConfig } from '@geonetwork-ui/util/app-config'
import {
  SortByEnum,
  SortByField,
} from '@geonetwork-ui/common/domain/model/search'

@Injectable({
  providedIn: 'root',
})
export class EditorRouterService extends RouterService {
  override buildRoutes(): Routes {
    return appRoutes
  }

  override getSearchRoute(): string {
    return 'catalog/search'
  }

  getDatahubSearchRoute(): string {
    return new URL(
      `${getGlobalConfig().DATAHUB_URL}/search`,
      window.location.toString()
    ).toString()
  }

  override getDefaultSort(): SortByField {
    return SortByEnum.CHANGE_DATE
  }
}
