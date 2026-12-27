---
outline: deep
---

# Web components

Visit the online [demo page](https://geonetwork.github.io/geonetwork-ui/main/demo/webcomponents/).
This directory contains [Web Components](https://developer.mozilla.org/en-US/docs/Web/Web_Components) relying on the same code as the full GeoNetwork UI, and which are available for use in third-party apps.

All Web Components are prefixed with `gn-`.

[Take a look at the live showcase!](../webcomponents/)

## Use

Web Components are made to be easily included in any context. To do so, you have to:

- import the Web Component script exported by Angular (available via jsdelivr)
- include your Web Component in the HTML content.

```html
<script src="https://cdn.jsdelivr.net/gh/geonetwork/geonetwork-ui@wc-dist-v2.11.0/gn-wc.js"></script>
...
<gn-results-list api-url="https://dev.geo2france.fr/geonetwork/srv/api" catalog-url="https://dev.geo2france.fr/datahub/dataset/{uuid}" size="10" layout="ROW" show-more="button"></gn-results-list>
```

See [below](#publication-and-versioning) how to choose the version.

::: tip
The Web Components script also includes the [Standalone Search](./standalone-search.md).
:::

## Available Web Components

| Web Component                                  | Description                                                  |
| ---------------------------------------------- | ------------------------------------------------------------ |
| [`gn-search-input`](#search-input)             | search field with suggestions                                |
| [`gn-results-list`](#results-list)             | list of records                                              |
| [`gn-aggregated-records`](#aggregated-records) | values of a field, along with their number of records        |
| [`gn-figure-datasets`](#number-of-datasets)    | number of datasets in the catalog                            |
| [`gn-dataset-view-table`](#views-of-a-dataset) | data of a dataset, as a table                                |
| [`gn-dataset-view-chart`](#views-of-a-dataset) | data of a dataset, as a chart                                |
| [`gn-dataset-view-map`](#views-of-a-dataset)   | data of a dataset, on a map                                  |
| [`gn-map-viewer`](#map-viewer)                 | interactive map, to which layers of the catalog can be added |
| [`gn-datahub`](#datahub)                       | the complete [Datahub](../apps/datahub) application          |

::: warning
`gn-facets` is deprecated: it does not display anything anymore, and will be removed in a future version. To let users filter records, use `gn-datahub` or `gn-aggregated-records`.
:::

### Common attributes

All Web Components support the following attributes, except `gn-datahub` which [has its own](#datahub).

| Attribute                                                               | Description                                                                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `api-url`                                                               | URL of the GeoNetwork API, e.g. `https://my.host/geonetwork/srv/api`; **mandatory**                    |
| `search-id`                                                             | name of the search the Web Component belongs to, see below                                             |
| `primary-color`, `secondary-color`, `main-color` and `background-color` | see [the `[theme]` section](./configure.md#theme) of the configuration file; shades of grey by default |
| `main-font` and `title-font`                                            | same; e.g. `main-font="'Inter', sans-serif"`. The fonts have to be loaded by the page                  |
| `proxy-path`                                                            | see [Proxy](#proxy)                                                                                    |
| `text-language` and `metadata-language`                                 | see [Internationalization](#internationalization)                                                      |

If GeoNetwork is not on the same domain as the page, it has to accept [cross-origin requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS).

::: warning Several Web Components in the same page

- **All attributes above except `search-id` are shared by the whole page.** Give them the same value on each Web Component: it is not possible to use two catalogs, two themes or two languages in the same page.
- Web Components with the same `search-id`, or without any, **share the same search**: a `gn-search-input` thus filters the `gn-results-list` of the page. To display two different lists, give them a different `search-id`.

:::

### Search input

`gn-search-input` shows a search field with suggestions. See it [alone](../webcomponents/gn-search-input) or [along with a list of results](../webcomponents/gn-search-input.and-results).

```html
<gn-search-input api-url="https://www.geo2france.fr/geonetwork/srv/api" open-on-search="https://www.geo2france.fr/datahub/search?q=${search}" open-on-select="https://www.geo2france.fr/datahub/dataset/${uuid}"></gn-search-input>
```

| Attribute              | Description                                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `open-on-search`       | URL opened when validating the search; <code>${search}</code> is replaced by the text. If not set, the search is applied to the Web Components having the same `search-id`                                         |
| `open-on-select`       | URL opened when clicking on a suggestion; <code>${uuid}</code> is replaced by the identifier of the record and <code>${kind}</code> by its type (`dataset`, `service` or `reuse`; requires version 3.0.0 or above) |
| `placeholder`          | text shown in the empty field                                                                                                                                                                                      |
| `force-track-position` | set it to `force` if the list of suggestions does not stay next to the field when the page moves                                                                                                                   |

### Results list

`gn-results-list` shows the records matching a search. [See it in action](../webcomponents/gn-results-list).

| Attribute     | Description                                                                                                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout`      | `CARD` (default), `FEED`, `LIST`, `ROW`, `TEXT` or `TITLE`, in upper case; nothing is displayed with another value                                                                                                                                    |
| `size`        | number of records; defaults to `10`                                                                                                                                                                                                                   |
| `show-more`   | how to show the next records: `button`, `auto` (when scrolling to the end of the list) or `none` (default)                                                                                                                                            |
| `catalog-url` | URL opened in a new tab when clicking on a record; <code>{uuid}</code> is replaced by the identifier of the record                                                                                                                                    |
| `query`       | initial search: either a text or a JSON object. It is replaced when the user makes another search                                                                                                                                                     |
| `filter`      | JSON object with the values accepted for each field of the [GeoNetwork search index](../developers/elasticsearch.md), e.g. <code>{"cl_hierarchyLevel.key": {"dataset": true}}</code>. It always applies, including when the user makes another search |

::: warning
The identifier of the record is written <code>{uuid}</code> in `catalog-url`, but <code>${uuid}</code> in the `open-on-select` attribute of `gn-search-input`.
:::

### Aggregated Records

`gn-aggregated-records` shows the values of a field along with their number of records, for instance all available formats. Clicking on a value shows the corresponding records. [See it in action](../webcomponents/gn-aggregated-records).

It requires version 3.0.0 or above: nothing is displayed with the previous ones.

```html
<gn-aggregated-records api-url="https://www.geo2france.fr/geonetwork/srv/api" aggregation-field="format"></gn-aggregated-records>
```

| Attribute               | Description                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aggregation-field`     | name of the field in the [GeoNetwork search index](../developers/elasticsearch.md), e.g. `format`, `cl_topic.default` (topics) or `tag.default` (keywords); **mandatory** |
| `aggregation-max-count` | maximum number of values, sorted alphabetically; defaults to `20`                                                                                                         |

### Number of datasets

`gn-figure-datasets` shows the number of datasets in the catalog. It only has the common attributes. [See it in action](../webcomponents/gn-figure-datasets).

### Views of a dataset

`gn-dataset-view-table`, `gn-dataset-view-chart` and `gn-dataset-view-map` show the data of a dataset. If it has several sources of data, the first supported one is used. See the [table](../webcomponents/gn-dataset-view-table), the [chart](../webcomponents/gn-dataset-view-chart) and the [map](../webcomponents/gn-dataset-view-map) in action.

```html
<gn-dataset-view-chart api-url="https://my.host/geonetwork/srv/api" dataset-id="8c2f4e2b-8661-43eb-83f7-cfc9085e8d37" chart-type="bar" x-property="city" y-property="population" aggregation="sum" style="width: 100%; height: 500px"></gn-dataset-view-chart>
```

| Attribute     | Description                                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dataset-id`  | identifier (UUID) of the record; it must be a dataset; **mandatory**                                                                               |
| `chart-type`  | chart only: `bar`, `bar-horizontal`, `line`, `line-interpolated` or `pie`; **mandatory**                                                           |
| `x-property`  | chart only: property used to group the data; defaults to the first text property                                                                   |
| `y-property`  | chart only: property used to compute the values; defaults to the first numeric property                                                            |
| `aggregation` | chart only: how to compute the values: `sum`, `min`, `max`, `average` or `count`; defaults to `sum`, or to `count` if there is no numeric property |

The size of these Web Components has to be set, for instance with the `style` attribute as above. The data is read by the browser: its server has to accept cross-origin requests, otherwise use a [proxy](#proxy).

### Map viewer

`gn-map-viewer` shows an interactive map, to which users can add layers of the catalog. It only has the common attributes, and its size has to be set. [See it in action](../webcomponents/gn-map-viewer).

### Datahub

`gn-datahub` shows a complete [Datahub](../apps/datahub) application. [See it in action](../webcomponents/gn-datahub).

```html
<gn-datahub config-url="https://my.host/datahub-config.toml"></gn-datahub>
```

| Attribute       | Description                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `config-url`    | URL of a [configuration file](./configure.md), which contains among others the URL of the GeoNetwork API and the colors; **mandatory** |
| `text-language` | see [Internationalization](#internationalization)                                                                                      |

Other attributes, such as `api-url` and the colors, are ignored: use the configuration file instead.

The differences with the Datahub application are the following:

- users cannot log in; the features which depend on it, such as comments and favorites, are not available
- the current page is stored after a `#` in the address, e.g. `https://my.host/my-page#/search?q=road`

### Changing attributes

Attributes can be changed at any time with JavaScript, except the following ones, which are only read once: the [common attributes](#common-attributes) other than `text-language`, `dataset-id`, `aggregation-field` and `aggregation-max-count`.

```html
<button id="changeSizeBtn">Change size</button>
<gn-results-list api-url="https://dev.geo2france.fr/geonetwork/srv/api"></gn-results-list>

<script>
  const wc = document.getElementsByTagName('gn-results-list')[0]
  const btn = document.getElementById('changeSizeBtn')
  btn.addEventListener('click', () => (wc.size = 3))
</script>
```

## Proxy

Web Components support the following attribute for handling proxification of URLs:

- `proxy-path`: identical to the [`proxy_path` configuration option](./configure.md#global)

## Internationalization

Web Components support the following attributes for handling internationalization:

- `text-language`: the language to use for labels; can be either be `browser` (will use the browser language) or a 2-char code (e.g. `en`); defaults to `browser`
- `metadata-language`: identical to the [`metadata_language` configuration option](./configure.md#global)

## Publication and Versioning

The Web Component script is automatically built upon merges on main and for releases. These builds are made available via a jsdelivr CDN, which points at `wc-dist` branches in the github repository. There is a `wc-dist` branch for every release tag > `v2.0.0` as well as `wc-dist-main`.

You can choose the version of the Web Component script you wish to use by indicating the corresponding value in the script's URL e.g. `wc-dist-v2.11.0`. The available versions are the same as [the releases of GeoNetwork-UI](https://github.com/geonetwork/geonetwork-ui/releases).

::: warning
`wc-dist-main` is the development version: it changes each time a change is merged. Do not use it in production.
:::

## HTML embedder

The file [`wc-embedder.html`](https://github.com/geonetwork/geonetwork-ui/blob/main/tools/webcomponent/wc-embedder.html) can be used to wrap a geonetwork-ui Web Component into a full HTML page,
for example to be used in an [iframe](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe).

To use it, specify the version, the name and the attributes of the Web Component to be created when accessing the page:

```
wc-embedder.html?v=v2.11.0&e=gn-dataset-view-table&a=api-url=https://dev.geo2france.fr/geonetwork/srv/api&a=dataset-id=8c2f4e2b-8661-43eb-83f7-cfc9085e8d37&a=primary-color=%230f4395&a=secondary-color=%238bc832&a=main-color=%23555&a=background-color=%23fdfbff
```

> Note the `#` being encoded to `%23`

The following query parameters are supported:

- `v` (single, **mandatory**): version of the Web Components, such as `v2.11.0` (see [above](#publication-and-versioning)); nothing is displayed without it
- `e` (single): element name, such as `gn-results-list`
- `a` (multiple): attributes, specified in the following format: `a=attribute-name=attribute-value`

The created element will be sized to take the full width and height of the page, thus allowing precise sizing when used in an iframe.

The HTML embedder is available in all docker images, e.g. http://localhost:8080/datahub/wc-embedder.html. The Datahub can use it to let users share a view of the data: see the [`web_component_embedder_url` setting](./configure.md#global).

## Contributing

To build the Web Components or to create a new one, see [the documentation for developers](../developers/webcomponents.md).
