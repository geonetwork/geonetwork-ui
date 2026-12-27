---
outline: deep
---

# Routing

The `feature/router` library links the address of the page to the state of the application: current record, search filters, sort and page. This is what makes a search result page shareable.

It relies on the [Angular router](https://angular.dev/guide/routing) and on [`@ngrx/router-store`](https://ngrx.io/guide/router-store).

## Routes of the Datahub

| Route                                                | Page                                                     |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `/news`                                              | Home page; other unknown addresses are redirected to it  |
| `/search`                                            | Search results                                           |
| `/organisations`                                     | List of organizations                                    |
| `/dataset/:uuid`, `/service/:uuid` or `/reuse/:uuid` | Record, depending on [its kind](../guide/record-kind.md) |
| `/organization/:name`                                | Organization                                             |

If the kind in the address is not the one of the record, the address is corrected once the record is loaded. This means that `/dataset/:uuid` can always be used to link to a record.

The routes of the Metadata Editor are defined in [`app.routes.ts`](https://github.com/geonetwork/geonetwork-ui/blob/main/apps/metadata-editor/src/app/app.routes.ts).

## Search parameters

The address of a search contains one parameter for each active [search field](../guide/search-fields.md), as well as:

- `_sort`: sort criteria separated by commas, with a `-` prefix for a descending order
- `_page`: page number, starting from 1

For instance:

```
/search?q=forest&organization=My%20Org,Other%20Org&changeDate=2024-01-01..2024-12-31&_sort=-createDate&_page=2
```

- Values of a same field are separated by commas; a comma inside a value is written as `%2C` (then encoded again as `%252C` in the address).
- Date ranges are written as `start..end`, and either one can be left out: `2024-01-01..` means "since January 1st, 2024".
- When a full text search is made, results are sorted by relevancy (`_sort=-_score`) unless another sort is given.

## Using the router in an application

### 1. Declare the routes

`DefaultRouterModule` needs the components to display for each type of page, and the identifier of the search which is bound to the address:

```ts
import { DefaultRouterModule } from '@geonetwork-ui/feature/router'

DefaultRouterModule.forRoot({
  searchStateId: 'mainSearch',
  searchRouteComponent: SearchPageComponent,
  recordRouteComponent: RecordPageComponent,
  serviceRouteComponent: RecordPageComponent,
  reuseRouteComponent: RecordPageComponent,
  organizationRouteComponent: OrganizationPageComponent,
})
```

This creates the `/search`, `/dataset/:metadataUuid`, `/service/:metadataUuid`, `/reuse/:metadataUuid` and `/organization/:name` routes.

### 2. Bind the search to the address

Add the `gnUiSearchRouterContainer` directive with the same identifier around the components that take part in the search:

```html
<div gnUiSearchRouterContainer="mainSearch">
  <router-outlet></router-outlet>
</div>
```

Inside this element, any change made through the `SearchService` updates the address, and the search state is then updated from the address. Only one search can be bound to the address in an application; other searches should use the `gnUiSearchStateContainer` directive, see [State management](./state-management.md).

### 3. Navigate

Use the `RouterFacade` instead of the Angular `Router`, so that the code does not depend on the routes chosen by the application:

- `goToMetadata(record)` and `goToOrganization(name)`
- `setSearch(params)`: opens the search with these parameters only
- `updateSearch(params)`: same, but keeps the other parameters
- `back()` and `forward()`
- `currentRoute$`, `pathParams$` and `searchParams$` to observe the current address

### Using other routes

To change the routes, provide a class with the same methods as `RouterService`, as done by [the Datahub](https://github.com/geonetwork/geonetwork-ui/blob/main/apps/datahub/src/app/router/datahub-router.service.ts):

```ts
{ provide: RouterService, useClass: MyRouterService }
```

- `initRoutes()` sets the routes when the application starts
- `getSearchRoute()` and `getOrganizationPageRoute()` give the paths used by the `RouterFacade`
- `getDefaultSort()` gives the sort used when there is none in the address

### Keeping a page in memory

A route with `data: { shouldDetach: true }` is not destroyed when leaving it. When coming back, the page is shown as it was, without loading its content again. The Datahub uses this for the search results, for instance.
