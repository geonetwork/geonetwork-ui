import { RenderMode, ServerRoute } from '@angular/ssr'
import {
  ROUTER_ROUTE_DATASET,
  ROUTER_ROUTE_REUSE,
  ROUTER_ROUTE_SERVICE,
} from '@geonetwork-ui/feature/router'

/**
 * Only the record pages are rendered by the server, for search engines and link
 * previews; the other pages are rendered by the browser, as before
 */
export const serverRoutes: ServerRoute[] = [
  ...[ROUTER_ROUTE_DATASET, ROUTER_ROUTE_SERVICE, ROUTER_ROUTE_REUSE].map(
    (route): ServerRoute => ({
      path: `${route}/:metadataUuid`,
      renderMode: RenderMode.Server,
    })
  ),
  { path: '**', renderMode: RenderMode.Client },
]
