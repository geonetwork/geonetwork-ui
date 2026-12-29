---
outline: deep
---

# Migrating a Custom Application

This page lists the changes of the [NPM package](./custom-app) which need a change in the applications using it.

## 3.1

### Stricter types

These changes only concern the types, nothing changes when the application runs.

- `InteractiveTableComponent` knows the type of its items: `(itemClick)="onClick($event)"` receives an item of `[items]` instead of `unknown`.
  The casts which were needed can be removed.

The package is now compiled with the `strict` mode of TypeScript, so its types say when a value can be missing. They already could be
missing before, the types just did not tell. Your application is only concerned if it uses `strict` or `strictNullChecks` itself:

| Type                                                                                        | Change                                     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `CatalogRecord`: `ownerOrganization`, `recordUpdated`, `recordPublished`, `defaultLanguage` | can be `null`                              |
| `CatalogRecord`: `status` (dataset), `lineage` (dataset and reuse)                          | can be `null`                              |
| `DatasetTemporalExtent`: `start` and `end`                                                  | optional, and can be `null`                |
| `PlatformServiceInterface.getMe()`                                                          | gives `null` when nobody is logged in      |
| `RecordsRepositoryInterface.hasRecordChangedSinceDraft()`                                   | `user` and `date` can be `undefined`       |
| `SearchFacade`: `layout$` and `sortBy$`                                                     | `undefined` until a value is set           |
| `MapUtilsService.getRecordExtent()`                                                         | gives `null` when the record has no extent |

```ts
// before
const owner = record.ownerOrganization.name
this.platformService.getMe().subscribe((user) => (this.userName = user.name))
// after
const owner = record.ownerOrganization?.name ?? ''
this.platformService.getMe().subscribe((user) => (this.userName = user?.name ?? ''))
```

### DCAT-AP converter loaded on demand

`DcatApConverter` now loads its fields mapping, and the `rdflib` library, on the first conversion. It is used as before, but it does not have
the protected `readers` and `writers` properties any more. A class which extends it to change a field has to change the converted record instead:

```ts
export class MyConverter extends DcatApConverter {
  async readRecord(document: string) {
    const record = await super.readRecord(document)
    return { ...record, title: record.title.trim() }
  }
}
```

## 3.0

### Pagination components receive values instead of the list

The pagination components used to receive the whole list component (`[listComponent]`) and to read its properties. Angular could
not know when these properties changed, so these components had to be checked all the time. They now receive the state of the list, and
tell which page is requested.

| Component                     | Before            | After                                                           |
| ----------------------------- | ----------------- | --------------------------------------------------------------- |
| `gn-ui-pagination`            | `[listComponent]` | `[currentPage]`, `[pagesCount]`, `(pageChange)`                 |
| `gn-ui-pagination-buttons`    | `[listComponent]` | `[currentPage]`, `[pagesCount]`, `(pageChange)`                 |
| `gn-ui-pagination-dots`       | `[listComponent]` | `[currentPage]`, `[pagesCount]`, `(pageChange)`                 |
| `gn-ui-previous-next-buttons` | `[listComponent]` | `[isFirstPage]`, `[isLastPage]`, `(previousPage)`, `(nextPage)` |

The page numbers are still 1-based. The other inputs (`hideButton`, `containerClass`, `displayLabels`) do not change.

If the build of your application fails with `Can't bind to 'listComponent' since it isn't a known property of 'gn-ui-pagination'`, follow one of these examples.

#### A component which paginates its own content

```html
<!-- before -->
<gn-ui-pagination [listComponent]="this"></gn-ui-pagination>

<!-- after -->
<gn-ui-pagination [currentPage]="currentPage" [pagesCount]="pagesCount" (pageChange)="goToPage($event)"></gn-ui-pagination>
```

The component does not have to implement `Paginable` any more. Here is all it needs:

```ts
@Component({
  selector: 'app-my-list',
  templateUrl: './my-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PaginationComponent],
})
export class MyListComponent {
  @Input() items: string[] = []
  pageSize = 10
  currentPage = 1

  get pagesCount() {
    return Math.ceil(this.items.length / this.pageSize)
  }
  get visibleItems() {
    const start = (this.currentPage - 1) * this.pageSize
    return this.items.slice(start, start + this.pageSize)
  }

  goToPage(page: number) {
    this.currentPage = page
  }
}
```

#### The results of a search

The values come from the `SearchFacade`, so there is nothing to keep in the component:

```html
<gn-ui-pagination-buttons [currentPage]="searchFacade.currentPage$ | async" [pagesCount]="searchFacade.totalPages$ | async" (pageChange)="searchService.setPage($event)"></gn-ui-pagination-buttons>
```

#### Buttons next to a carousel or a block list

`CarouselComponent` and `BlockListComponent` keep the same properties and methods:

```html
<!-- before -->
<gn-ui-previous-next-buttons [listComponent]="list"></gn-ui-previous-next-buttons>

<!-- after -->
<gn-ui-previous-next-buttons [isFirstPage]="list.isFirstPage" [isLastPage]="list.isLastPage" (previousPage)="list.goToPrevPage()" (nextPage)="list.goToNextPage()"></gn-ui-previous-next-buttons>

<gn-ui-block-list #list (listChanges)="updateView()">...</gn-ui-block-list>
```

The content of the list is known after the first display. If the component around it uses the `OnPush` strategy, refresh it with the `listChanges`
event of the block list, or `currentStepChange` for the carousel:

```ts
private changeDetector = inject(ChangeDetectorRef)

updateView() {
  this.changeDetector.detectChanges()
}
```

### The router does not need the components of the pages

The record pages are now recognized by the `metadataUuid` param of their route, and no longer by their component. In `DefaultRouterModule.forRoot()`:

- remove `serviceRouteComponent` and `reuseRouteComponent`, which were never used;
- `searchRouteComponent`, `recordRouteComponent` and `organizationRouteComponent` are now optional: they are only needed by the default routes of `RouterService`.

The components of the pages are no longer in the NgRx state of the router: `RouterFacade.currentRoute$` still gives the params, the data and the address of the route, but not its `component`.

The record of `MdViewFacade` is now closed when its page is left for any other page, and not only for the search.

### All the components use the `OnPush` strategy

A component is checked again when one of its inputs receives **another value**, when an event comes from its template, or when an observable
used with `async` emits. Two habits do not work any more:

- changing the content of an object or an array given to a component; give a new one instead:

  ```ts
  // before
  this.choices.push(newChoice)
  // after
  this.choices = [...this.choices, newChoice]
  ```

- writing an input from the code (`component.title = 'new title'`), often seen in the unit tests; use the reference of the component instead:

  ```ts
  fixture.componentRef.setInput('title', 'new title')
  fixture.detectChanges()
  ```

### The animation of the favorite star is created when it plays

`StarToggleComponent` no longer has an `overlay` property: the animated star only exists while its animation plays. Nothing to change if you only
use the `gn-ui-star-toggle` tag.

### More components use the translations

Buttons and links made of an icon only now have a translated name for screen readers. If the unit tests of your application fail with
`No provider found for TranslateService`, add `provideI18n()` (from `@geonetwork-ui/util/i18n`) to their providers.

This concerns the components which had no text before: application banner, notifications, badges, date pickers, search field, pagination,
sortable list, truncated text, bubble with the full content of a table cell, preview of an image,
message of an alert, loading indicator.

### The filter dropdowns are dialogs

The panel opened by `gn-ui-dropdown-multiselect` and `gn-ui-date-range-dropdown` has the `dialog` role instead of `listbox`, because it contains
a search field, check boxes or calendars. Tests which look for `[role=listbox]` in these panels must look for `[role=dialog]`.

### Darker borders, buttons and secondary texts

Borders of the fields, secondary buttons and secondary texts use darker grays, and links in a text are underlined.

`gray-800`, `gray-900` and `gray-950` are now darkened, when needed, until they are readable on the background of the theme. They do not change with
the default theme. The names of the colors do not change either: if your application overrides these colors, it keeps its own.

### Headings of the record lists

The titles of the records in the news feed, in the lists and in the cards of the results are `h3` instead of `h1`, so that a page has a single `h1`. In the
rows of the results, they are `h2` instead of `h4`.

`gn-ui-internal-link-card` has a new `[headingLevel]` input (`4` by default, as before). Style sheets and tests which target these tags must be
adapted.

### The link of a record card no longer contains the card

A link cannot contain buttons, such as the favorite star. In `gn-ui-internal-link-card` and `gn-ui-record-preview-feed`, the link is now a
transparent layer above the card, and the content of the card is next to it. A click anywhere on the card still opens the record.

A style sheet or a test which targets the card as `a.record-card` must now use `.record-card`.

### More precise types

These changes only concern the types, nothing changes when the application runs.

- `DropdownSelectorComponent`, `AutocompleteComponent`, `SortableListComponent`, `InlineFilterComponent` and `FormFieldSimpleComponent` know the type of their
  values: `(selectValue)="onChange($event)"` receives the type of the choices instead of `unknown`. The casts which were needed can be removed.
- `metricSelect` of `RecordsMetricsComponent` is typed as what it emits: `{ term: string, count: number }`.
