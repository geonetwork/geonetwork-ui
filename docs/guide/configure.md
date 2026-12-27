---
outline: deep
---

# Configuration of a GeoNetwork-UI application

Each application can rely on its own system for configuration. This page lists the main ones.

## TOML file

### Introduction

Most applications such as the [Datahub](../apps/datahub.md) rely on a file called `default.toml` which is part of its available assets. **This file is loaded and read before anything else is done**, e.g. bootstrapping the application.

This file uses the [TOML format](https://toml.io/en/), which is an easy-to-read format composed of sections, each of them containing key-value pairs. Comments are also present in the default file to help customizing it.

In a deployed application, the file is located at `assets/configuration/default.toml`. With Docker, see how to [provide a custom configuration file](./run.md#specifying-a-custom-configuration-file).

Some additional notes:

- Languages in the configuration should be specified using [two-letters ISO 639-1 codes](https://en.wikipedia.org/wiki/List_of_ISO_639-1_codes); 3-character codes might work but using them is not recommended
- Tokens in URL templates are specified using the `${token_name}` syntax
- In TOML, arrays of tables like `[[search_preset]]`, `[[custom_filter]]`, `[[map_layer]]` define sections themeselves. Note that any parameter defined after them is part of this section and not the thematic section before (like`[search]`or`[map]`).

### Mandatory settings

The Datahub and the Metadata Editor cannot start without the following settings:

- in `[global]`: `geonetwork4_api_url`
- in `[theme]`: `primary_color`, `secondary_color`, `main_color` and `background_color`

Some optional sections also have mandatory settings, which must be present in each section of that name:

- in `[[map_layer]]`: `type`
- in `[[search_preset]]`: `name`
- in `[[custom_filter]]`: `name` and `base_filter`

If one of these is missing, or if the file cannot be found or read, the page shows "The application could not start" followed by the reason. The `gn-datahub` web component stays empty instead, and the reason is only visible in the browser console.

Settings which are not recognized are ignored, with a warning in the browser console. On the other hand, the _type_ of the values is not checked: write numbers and booleans without quotes. For instance, `limit = "5"` or `do_not_use_default_basemap = "false"` will not work as expected.

Some sections depend on another one, which can be empty but must be present:

- `[[map_layer]]` sections are ignored without a `[map]` section
- `[[search_preset]]` and `[[custom_filter]]` sections are ignored without a `[search]` section

### Settings used by each application

The same file can be used for the Datahub and the Metadata Editor, but the latter only reads some of the settings:

| Section                                              | Datahub                                                | Metadata Editor                                                     |
| ---------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------- |
| `[global]`                                           | all, except `logout_url` and `settings_url`            | `geonetwork4_api_url`, `login_url`, `logout_url` and `settings_url` |
| `[theme]`                                            | all                                                    | all, except `header_foreground_color` and `thumbnail_placeholder`   |
| `[search]`, `[[search_preset]]`, `[[custom_filter]]` | all                                                    | none                                                                |
| `[metadata-quality]`                                 | all                                                    | none                                                                |
| `[editing]`                                          | `new_record_default_language`, for the reuse form only | all                                                                 |
| `[map]`, `[[map_layer]]`                             | all                                                    | none                                                                |
| `[translations.xy]`                                  | all                                                    | all                                                                 |

### Sections

#### `[global]`

- `geonetwork4_api_url`

  This URL (relative or absolute) must point to the API endpoint of a GeoNetwork 4.x instance, such as "/geonetwork/srv/api".

- `proxy_path` (optional)

  This should point to a proxy to avoid CORS errors on some requests (data preview, OGC capabilities etc.). The actual URL will be appended after this path, e.g. : https://my.proxy/?url=http%3A%2F%2Fencoded.url%2Fservice.

  This is an optional parameter: leave empty to disable proxy usage. See [this section of the run guide](./run#proxy) for more information.

- `languages` (optional)

  This optional parameter defines the languages that will be provided in the UI language switcher. If not indicated, the language switcher is not shown.

  Available languages are: `en`, `de`, `es`, `fr`, `it`, `nl`, `pt` and `sk`.

  Languages should be provided as ISO 639 codes in an array, for instance:

  ```toml
  languages = ['en', 'fr', 'de']
  ```

  More information about the translation can be found in the [relevant documentation](../developers/i18n.md)

- `metadata_language` (optional)

  This optional parameter lets you specify which language to use when searching in the catalog connected to GeoNetwork-UI. This might improve the search experience by showing results relevant to your users' language.

  Use [ISO 639 language codes](https://en.wikipedia.org/wiki/List_of_ISO_639-1_codes) to indicate the language used in the search (e.g. `fr` or `de`). Alternatively, a value of `current` will use the current language of the User Interface.

  If not indicated, the search will be done across all localized values for each record, potentially showing more results that expected or unrelated results.

  ::: tip
  Indicating a language in `metadata_language` according to the queried catalog will make the search more efficient.
  :::

- `login_url` (optional)

  This optional URL should point to the login page that allows authentication to the GeoNetwork-UI backend (e.g. GeoNetwork).

  If not indicated, the login page of GeoNetwork is used: `/geonetwork/srv/${lang3}/catalog.signin?redirect=${current_url}`. This default value only works if GeoNetwork is available under `/geonetwork` on the same domain.

  The following placeholders can be part of this URL:

  - `${current_url}`: replaced by the current browser URL

  - `${current_path}`: replaced by the _path component_ of the current browser URL; in a URL like https://my.host.org/hello/world?param=value, the _path component_ is `/hello/world?param=value` (it includes anything after the first `/`, including query params and hash fragments)

  - `${lang2}`, `${lang3}`: replaced by the ISO-639 code of the current language, respectively in 2- or 3-characters format

  Example for a platform relying on CAS:

  ```toml
  login_url = "/cas/login?service=${current_url}"
  ```

- `logout_url` (optional, Metadata Editor only)

  This optional URL is used by the logout button. If not indicated, the one of GeoNetwork is used: `/geonetwork/signout`.

  The application calls this URL in the background, then goes to the root of the domain. This means that the URL has to be on the same domain as the application, or to accept [cross-origin requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS); otherwise the user is not redirected and an error is printed in the browser console.

- `settings_url` (optional, Metadata Editor only)

  This optional URL is opened when clicking on the user name. If not indicated, the user administration page of GeoNetwork is used: `/geonetwork/srv/${lang3}/admin.console#/organization/users?userOrGroup=`.

  Only the `${lang3}` placeholder can be part of this URL.

  ::: tip GeoNetwork is not available under `/geonetwork`, or login is handled by another service
  The three URLs above have to be changed together. For instance, with GeoNetwork available under `/catalog` and a platform relying on CAS:

  ```toml
  login_url = "/cas/login?service=${current_url}"
  logout_url = "/cas/logout"
  settings_url = "/catalog/srv/${lang3}/admin.console#/organization/users?userOrGroup="
  ```

  :::

- `web_component_embedder_url` (optional)

  This optional URL should point to the static html page [`wc-embedder.html`](https://github.com/geonetwork/geonetwork-ui/blob/1533e02e24258814ef19f21e991a45e01fd06f36/tools/webcomponent/wc-embedder.html) which allows displaying any GeoNetwork-UI web component (e.g. chart or table) via a permalink.

  URLs can be indicated from the root of the same server starting with a "/" or as an external URL. Be conscious of potential CORS issues when using an external URL.

  The default location in the dockerized Datahub app is for example "/datahub/wc-embedder.html".

  If the URL is not indicated, no permalinks will show up in the UI.

- `contact_email` (optional)

  Enables displaying a "contact block" wherever relevant in applications.

- `reuse_form_url` (optional)

  Address of the Metadata Editor. If set, the Datahub offers a button on the datasets to declare a reuse; it is only shown to authenticated users who are allowed to edit records in at least one group. Once the form is filled, a reuse record is created and opened in a simplified page of the Metadata Editor. The records of reuses can also be edited and deleted from the Datahub.

  ```toml
  reuse_form_url = "/metadata-editor"
  ```

- `datahub_url` (optional)

  deprecated - not used currently

- `edit_url_template` (optional)

  URL template allowing opening datasets in an editor; if set, applications such as the Datahub will offer a button in the header to open the currently-viewed dataset in an editor.

  The template must include the following placeholders, which allow applications to inject the correct values when generating the final URL:

  - `${record_id}`: identifier of the record

  Example for an integration with the Metadata-Editor:

  ```toml
  edit_url_template = '/metadata-editor/edit/${record_id}'
  ```

#### `[theme]`

::: tip
All parameters in this section are expressed using CSS formats; references:

- for color: https://developer.mozilla.org/en-US/docs/Web/CSS/color
- for font families: https://developer.mozilla.org/en-US/docs/Web/CSS/font-family
- for background: https://developer.mozilla.org/en-US/docs/Web/CSS/background
  :::

* `primary_color`, `secondary_color`, `main_color` and `background_color`

  These colors constitute the building blocks of the visual theme of an application. Color scales will be derived from them automatically to offer relevant contrasts and engaging visuals.

  Note that `main_color` is the all-purpose text color, usually very close to black. `background_color` is the general page background, usually very close to white.

* `header_background` and `header_foreground_color` (optional)

  These optional parameters indicate which background should be used for the main header and the text color used on top of the background. The color should be chosen to contrast well with the background (defaults to white).

  By default, the background is an image provided with the application: `center /cover url('assets/img/header_bg.webp')`.

* `thumbnail_placeholder` (optional)

  This optional parameter allows overriding the fallback image that should be used for thumbnails in case the metadata record has no thumbnail image URL or it fails to load.

* `main_font` and `title_font` (optional)

  These optional parameters allow changing fonts used in the app. The default ones are _Rubik_ and _Readex Pro_ (for titles) in the Datahub, _Inter_ and _Petrona_ (for titles) in the Metadata Editor.

* `fonts_stylesheet_url` (optional)

  If using custom fonts, specify a URL pointing to a stylesheet defining these fonts. Default fonts are available locally in the application assets. Fonts can also be loaded from third-party services, for instance:

  ```toml
  fonts_stylesheet_url = "https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;700&family=Permanent+Marker&display=swap"
  ```

  ::: warning Potential GDPR implications
  Using fonts coming from third-party services (e.g. Google Fonts) might require asking for explicit user consent as the user's IP address might be shared with said service
  :::

- `favicon` (optional)

  Use this setting to set a custom URL for the favicon; by default, "/favicon.ico" will be used.

#### `[search]`

- `record_kind_quick_filter` (optional)

Indicates whether the quick filter (by record kind dataset, service or reuse) below the search filters is displayed or not. Defaults to `true`.

- `limit` (optional)

Indicates the number of records displayed per page in the news and search pages of the Datahub. A high value may lead to performance issues and a lower EcoIndex score. The default is 10; a value of 5 is recommended for better EcoIndex performance.

- `filter_geometry_url` or `filter_geometry_data` (optional)

Specifies a GeoJSON geometry to be used as filter. The GeoJSON geometry can be specified either as URL or inline data.

The filter geometry does not actually exclude results from the search; instead, it simply "boosts" the relevancy of results in that geometry.

::: tip

This parameter has no effect if results are not sorted by relevancy!

:::

The following logic is applied when a filter geometry is provided:

| Location of the record relative to the filter geometry                | Relative boost |
| --------------------------------------------------------------------- | -------------- |
| **within the geometry** and **close to the geometry center**          | `+1`           |
| **within the geometry** but **on the outskirt** of the geometry       | `+0.75`        |
| **intersecting the geometry** and **on the outskirt** of the geometry | `+0.5`         |
| **intersecting the geometry** but slightly further from the geometry  | `0`            |
| not intersecting but **close to the geometry**                        | `-0.5`         |
| **intersecting** but **located very far away**                        | `-0.75`        |
| not intersecting and far away                                         | `-1`           |

::: info

If the GeoJSON object contains multiple features, only the geometry of the first one will be kept.

:::

- `advanced_filters` (optional)

The advanced search filters available to the user can be customized with this setting.
For a list of supported search fields, see [this documentation page](../guide/search-fields.md). Any unknown field will be ignored.

By default, the filters are `'organization'`, `'format'`, `'publicationYear'`, `'topic'`, `'isSpatial'` and `'license'`.

The filters should be provided as an array, for instance:

```toml
advanced_filters = ['organization', 'inspireKeyword', 'keyword', 'topic']
```

An entry holding a prefix (e.g. `'myOrg:myFilter'`) does not refer to a search field but to a custom filter,
which has to be declared in a `[[custom_filter]]` section (see below); entries without a matching
`[[custom_filter]]` section are ignored.

The `'spatialExtent'` filter offers both the import of a GeoJSON file and the search of a place through the geocoding provider (see `geocoding_provider` below).

⚠️ **WARNING**: `'resourceType'` filter has been deprecated, please use `'recordKind'` instead. Using both filters is not recommended as it may imply some inconsistencies in the page results. `'resourceType'` filter will fetch records of all type (instead of `featureCatalog`), whereas `'recordKind'` filter will fetch `datasets` (which are `datasets`, `featureCatalog` that are `datasets`, and `series`), `services` and `reuse` (`application` and all kind of `map`).
For a detailed explanation on the classification system, see [this documentation page](../guide/record-kind.md).

⚠️ **Breaking change**: Records of type featureCatalog are not retrieved anymore.

- `spatial_extent_max_file_size` (optional)

  Maximum size, in megabytes, of the GeoJSON files which can be imported in the `'spatialExtent'` filter. There is no limit by default.

- `do_not_use_default_search_preset` (optional)

  If set to `true`, the two default pre-configured search badges ("The latest" and "The most popular") will not be shown under the main search bar. Defaults to `false`. Note that the "My favorites" badge cannot be disabled by configuration.

- `geocoding_provider` (optional)

  Selects the geocoding service used for location search (searching for a place name to move the map to). Defaults to `'geonames'`. One of:

  - `'geoadmin'`: the [Swiss Federal Geoportal search service](https://api3.geo.admin.ch/services/sdiservices.html#search)
  - `'geonames'`: the [GeoNames search webservice](http://www.geonames.org/export/geonames-search.html)
  - `'geoplateforme'`: the [French IGN Géoplateforme geocoding service](https://cartes.gouv.fr/aide/fr/guides-utilisateur/utiliser-les-services-de-la-geoplateforme/geocodage/)

- `geocoding_provider_options` (optional)

  Options passed to the selected `geocoding_provider`; supported options depend on the provider, see the `@geospatial-sdk/geocoding` API reference:

  - [`GeoadminOptions`](https://camptocamp.github.io/geospatial-sdk/docs/api/📦-geocoding/interfaces/GeoadminOptions.html)
  - [`GeonamesOptions`](https://camptocamp.github.io/geospatial-sdk/docs/api/📦-geocoding/interfaces/GeonamesOptions.html)
  - [`GeoplateformeOptions`](https://camptocamp.github.io/geospatial-sdk/docs/api/📦-geocoding/interfaces/GeoplateformeOptions.html)

  For example:

  ```toml
  geocoding_provider = "geoplateforme"
  geocoding_provider_options.index = "poi"
  geocoding_provider_options.category = "administratif"
  geocoding_provider_options.limit = 5
  ```

  ::: warning Settings to define along with the provider
  By default, the results are limited to 5. **This limit is lost as soon as `geocoding_provider` is set**: define `geocoding_provider_options.limit` as well (`geocoding_provider_options.maxRows` for `'geonames'`).

  GeoNames limits the number of requests of each account, and the default account is shared by all the applications which do not define their own. In production, use another provider or [create an account](https://www.geonames.org/login), then use its name:

  ```toml
  geocoding_provider = "geonames"
  geocoding_provider_options.username = "my_account"
  geocoding_provider_options.maxRows = 5
  ```

  :::

  ::: tip
  Some options can take arrays of values (for instance `index` and `category` for the `geoplateforme` provider). If a single value is given, it does not have to be wrapped in an array.
  :::

- `geocoding_provider_labels` (optional)

  The labels used when rendering a geolocation result (e.g. in the location search dropdown) can be customized. Note that each provider comes with sensible defaults.

  ![location-search-labels.png](../assets/location-search-labels.png)

  The labels are:

  - `main`: the name of the place, shown as the title of the result; defaults to `/label`
  - `secondary`: shown in a smaller, grey font above the main label; not shown by default
  - `tertiary`: appended to the main label, separated by a comma; not shown by default

  Each label is a [JSON Pointer](https://datatracker.ietf.org/doc/html/rfc6901) resolved against the geocoding result, which holds a default `label` and `properties`; `properties` holds the fields returned by the provider, so they differ from one provider to another (e.g. `/properties/citycode/0` for a Géoplateforme POI). If one of these properties point to an array (e.g. `["administratif", "commune"]`), the label will be the concatenation of these values with commas.

  Example configuration:

  ```toml
  geocoding_provider = "geoplateforme"
  geocoding_provider_labels.main = "/properties/name/0"
  geocoding_provider_labels.secondary = "/properties/category/1"
  geocoding_provider_labels.tertiary = "/properties/citycode/0"
  ```

#### `[[search_preset]]` (multiple, optional)

Search presets are shown in a prominent way in badges to the user and can be used to showcase certain records in the catalog or offer shortcuts to frequent search criteria.

Every search preset is composed of:

- a name for the preset, which can be a translation key (mandatory)
- a sort criteria (prepend the field name with - to do a descending sort):

  - `-resourceDate.date`
  - `-userSavedcount`
  - `-qualityScore`
  - `-_score`

    Note: Other fields of the records can be used as a sort criteria, but the sort drop-down will not display their entries.

- a set of filters, each of them being a key-value pair where the key is a [known search field](../guide/search-fields.md) and the value is an array of strings (optional)
- additionally, `filters.q` can be used to specify a full text search query

Multiple search presets can be defined like so:

```toml
[[search_preset]]
name = 'filterByName'
filters.q = 'full text search'
filters.organization = ['Org 1', 'Org 2']
filters.format = ['format 1', 'format 2']
filters.documentStandard = ['iso19115-3.2018']
filters.keyword = ['keyword 1', 'keyword 2']
filters.inspireKeyword = ['http://inspire.ec.europa.eu/theme/er']
filters.topic = ['boundaries']
filters.publicationYear = ['2023', '2022']
filters.isSpatial = ['yes']
filters.license = ['unknown']
sort = '-resourceDate.date'

[[search_preset]]
name = 'otherFilter'
filters.q = 'full text search'
```

      Note: Values for the same filter are treated with an OR logic, value for different filters are treated with an AND logic

#### `[[custom_filter]]` (multiple, optional)

Custom filters allow customizing default search filters by changing some parameters to them.
They can be referenced by their name in the `advanced_filters` setting of the `[search]` section.

Every custom filter is composed of:

- `name` (mandatory): name of the filter as it should appear in the `advanced_filters` setting; custom filters must have a prefix separated by a colon in their name, e.g.: "myOrg:myOrgKeywords"; case sensitive
- `base_filter` (mandatory): the search field the filter is based on; supported values are `'format'`, `'representationType'`, `'publicationYear'`, `'topic'`, `'inspireKeyword'`, `'keyword'`, `'documentStandard'`, `'producerOrg'`, `'publisherOrg'` and `'user'`
- `exclude_values` (optional): an array of values of the base filter which should not be offered to the user in the UI (e.g. dropdowns); the values are case-sensitive and support wildcards; it does not have any effect when custom filter fields are used in the URL
- `include_values` (optional): an array of values of the base filter which should be the only ones offered to the user in the UI (e.g. dropdowns); the values are case-sensitive and support wildcards; it does not have any effect when custom filter fields are used in the URL
- `label_key` (optional): a translation key used as the label of the filter; it can be defined in the
  `[translations]` sections. Defaults to the label of the base filter.

For instance:

```toml
advanced_filters = ['organization', 'myOrg:firstCustomFilter', 'myOrg:secondCustomFilter']

[[custom_filter]]
name = 'myOrg:firstCustomFilter'
base_filter = 'keyword'
exclude_values = ['my keyword 1', 'my keyword 2']
label_key = 'myOrg.firstCustomFilter'

[[custom_filter]]
name = 'myOrg:secondCustomFilter'
base_filter = 'keyword'
include_values = ['my keyword 3', 'my keyword 4']
label_key = 'myOrg.secondCustomFilter'

[translations.en]
'myOrg.firstCustomFilter' = 'My first filter'
'myOrg.secondCustomFilter' = 'My second filter'
```

#### `[metadata-quality]`

This section contains settings related to the [Metadata Quality](../guide/metadata-quality.md) system.

::: info How to enable the Metadata Quality system
To show Metadata Quality scores on records and allow sorting, enabling the setting below is not enough. An ElasticSearch pipeline also has to be registered; please refer to [this section](../guide/deploy.md#improved-search-fields) for more information.
:::

- `enabled` (optional)

  By default, the widget is not activated; to enable it, just set this parameter to "true".

#### `[editing]`

This section contains settings for metadata editing behavior in the Metadata Editor application.

- `new_record_default_language` (optional)

  Defines the default language assigned to newly created metadata records (e.g. `en`, `fr`, `de`).

  If not set, defaults to the current UI language.

  This setting is also used by the Datahub for the records created by the reuse form (see `reuse_form_url` above).

  ```toml
  [editing]
  new_record_default_language = "fr"
  ```

- `new_record_standard` (optional)

  Defines the metadata standard used when creating new records. Accepted values are `iso19139` and `iso19115-3`.

  If not set, defaults to `iso19139`.

  ```toml
  [editing]
  new_record_standard = "iso19115-3"
  ```

#### `[map]`

The map section lets you customize how maps appear and behave across GeoNetwork-UI applications.

- `max_zoom` (optional)

  Will limit the possibility to zoom in past a certain zoom level.

- `max_extent` (optional)

  Will limit the possibility to pan or zoom outside of an extent. Expressed as an array of _minX_, _minY_, _maxX_ and _maxY_ numerical components in the map view projection (EPSG:3857 by default), e.g.:

  ```toml
  max_extent = [-418263.418776, 5251529.591305, 961272.067714, 6706890.609855]
  ```

- `max_feature_count` (optional)

  Will not display a WFS layer in the map and in the chart if it has more features than the indicated number. A message will inform the user that the preview is disabled.

  There is no limit by default. The limit does not apply either to other types of data, nor when the service does not give the number of features.

  ::: info
  However, the table view will always display the features and, if supported by the service (should be WFS 2.0.0), will handle pagination.
  :::

- `do_not_tile_wms` (optional)

  ::: warning
  This setting has had no effect since version 2.4.0: WMS layers are always tiled.
  :::

  Will not use tiling when requesting WMS services. Defaults to `false` (WMS are tiled). Not using tiles for WMS might incur performance loss since the client will not benefit from an eventual tile cache anymore. On the other hand, visual quality might improve in case a map tile server does not handle neighbouring tiles correctly, e.g. symbols or text being cropped at tile boundaries. This can be set true to prevent visual conflicts on tile borders, if the WMS server does not add a gutter, for example. gn-ui does not add a gutter on the client side, in order to allow server-side caching.

- `do_not_use_default_basemap` (optional)

  If set to `true`, the default basemap will not be added to the map. Defaults to `false` (base map is shown).
  Use `[[map_layer]]` sections to define your own custom layers (see below)

- `external_viewer_url_template` (optional)

  URL template allowing opening map layers in an external viewer; if set, applications such as the Datahub will offer a button next to the map viewer to open the currently-viewed layers in an external viewer.

  The template must include the following placeholders, which allow applications to inject the correct values when generating the final URL:

  - `${service_url}`: URL of the data file or web service providing the layer (URL-encoded)
  - `${service_type}`: Type of layer; can be `wms`, `wfs` or `geojson`; the button is not shown for other types
  - `${layer_name}`: Name of the layer
  - `${mime_type}`: Preferred image format for WMS layers; resolves to `image/png` for WMS layers backed by vector data (WFS), `image/jpeg` otherwise; empty for non-WMS layers (URL-encoded)

  Example for an integration with MapStore viewer:

  ```toml
  external_viewer_url_template = 'https://my.sdi.org/mapstore/#/?actions=[{"type":"CATALOG:ADD_LAYERS_FROM_CATALOGS","layers":["${layer_name}"],"sources":[{"url":"${service_url}","type":"${service_type}"}],"options":[{"format":"${mime_type}"}]}]'
  ```

- `external_viewer_open_new_tab` (optional)

  If set to "true", the external viewer will open in a new tab when adding layers to it; if set to "false" (default), the external viewer will open in the same tab. Requires `external_viewer_url_template` to have any effect.

#### `[[map_layer]]` (multiple, optional)

One or several layers (as background or overlay) can be added to the map with the following properties:

- `type` (mandatory): Indicates the layer type. Possible values are "xyz", "wms", "wfs", "geojson" and "maplibre-style".
- `url` (mandatory for "xyz", "wms" and "wfs" types): Layer endpoint URL. For the "geojson" type: URL of the file, if `data` is not used.
- `name` (mandatory for "wms" and "wfs" types): indicates the layer name or feature type.
- `data` (for "geojson" type only): inline GeoJSON data as string.
- `styleUrl` (mandatory for "maplibre-style" type only): Maplibre style URL.
- `accessToken` (optional for "maplibre-style" type only): credential to access the basemap styles service

Layer order in the config is the same as in the map, the foreground layer being the last defined one.

Each layer is defined in its own `[[map_layer]]` section. For instance:

```toml
[[map_layer]]
type = "xyz"
url = "https://{a-c}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"

[[map_layer]]
type = "wfs"
url = "https://www.geo2france.fr/geoserver/cr_hdf/ows"
name = "masque_hdf_ign_carto_latin1"

[[map_layer]]
type = "geojson"
data = """
{
"type": "FeatureCollection",
"features": [{"type": "Feature", "geometry": {"type": "Point", "coordinates": [125.6, 10.1]}}]
}
"""

[[map_layer]]
type = "maplibre-style"
styleUrl = "https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/gris.json"
accessToken = "token_if_needed" # optional
```

#### `[translations.xy]`

To override translations in a specific language, use a "translations.xy" section where "xy" is a two-letter language code.

Example:

```toml
[translations.en]
results.sortBy.dateStamp = "Last time someone changed something"
[translations.fr]
results.sortBy.dateStamp = "Dernière fois que quelqu'un a modifié quelque chose"
```

::: tip Using HTML in translations
Translation keys ending with ".html" _can_ contain HTML markup, including inline CSS:

```toml
[translations.en]
catalog.welcome.html = """
Welcome to <span class="text-primary">Organization</span>'s<br>
wonderful <span style="font-size: 1.2em;">data catalogue</span>
"""
```

:::

::: tip Displaying translation keys in the UI
Including the `?debugTranslations=true` query parameter in the URL will display all translation keys instead of their translated values. This is useful when customizing translations keys in the configuration.

:::

### Backwards compatibility

A `default.toml` file authored for a previous release of GeoNetwork-UI _should_ always work when using a more recent version. There are two caveats:

- if upgrading to a higher major version (e.g. from 1.2.0 to 2.0.0), some breaking changes might occur; these changes and how to migrate the file will be documented in the release notes
- if some settings of the file become obsolete, a warning will be printed in the browser console when loading the app; this _should not_ break functionalities, but fixing those warnings by the administrator is recommended

As for translation keys, these are subject to change outside of major version bumps, so any overridden translation key in the configuration file might become obsolete between versions. Please refer to the release notes to get a list of obsolete translation keys and their replacements.

## Platform Service

### Introduction

Texts and translations are configured within Geonetwork, enabling users to easily update content through translation keys in the Geonetwork backoffice. GeoNetwork-UI takes advantage of this feature to translate or display specific content.

The applications read these keys from the `gnui` translation package of the GeoNetwork API. If it cannot be loaded, the keys are ignored and a warning is printed in the browser console: _Error while loading gnui language package_.

#### Application banner

If the translation key `application-banner` is available (not empty), the Geonetwork-UI will display a banner for the home page, catalog page, and organisation page.

- `application-banner` (optional)

  To configure your banner content, go to the Geonetwork backoffice > Settings > Languages & translations page, and add a new translation key `application-banner`. To remove/deactivate the banner, you need to remove the translation key in the Geonetwork backoffice.

#### Page titles

By default the datahub creates a page title for each page following the pattern `{pageTitle} | Datahub`. This pattern can be overridden by adding a translation key `datahub-page-title-pattern` in geonetwork with a new pattern as value, e.g. `MyDatahubApp - {pageTitle}`. Be sure to provide values for all languages you need.

The `pageTitle` within this pattern may be a metadata record title, an organisation title or a gn-ui translation key for one of the datahub pages (`datahub.pageTitle.home`, `datahub.pageTitle.organizations`, `datahub.pageTitle.recordSearch`). These can thus be overridden within the `default.toml` configuration like any other translation key.
