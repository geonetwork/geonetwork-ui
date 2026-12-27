---
outline: deep
---

# Troubleshooting

This page lists common issues met when deploying GeoNetwork-UI applications. In all cases, start by opening the [developer tools](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Tools_and_setup/What_are_browser_developer_tools) of your browser: the _Console_ tab shows errors and warnings, and the _Network_ tab shows failed requests.

[[toc]]

## The page is blank, or says "The application could not start"

**The configuration file is missing or invalid.** The message gives the reason: a file which was not found, a syntax error or [a mandatory setting](./configure.md#mandatory-settings) which is not there. Up to version 2.11, the page stays blank and the reason is only visible in the browser console.

Syntax errors often come from missing quotes, or from a setting written after a `[[map_layer]]`, `[[search_preset]]` or `[[custom_filter]]` section: it then belongs to that section, not to the previous one.

**The application is not served from the expected path.** The console then shows errors on JavaScript files (404, or an unexpected _MIME type_). The `<base href="/">` tag in the `index.html` file must contain the path under which the application is served, e.g. `<base href="/datahub/">`. The Docker images are already set up to be served from `/datahub/` and `/metadata-editor/`; the ZIP archives expect to be served from the root of the domain.

## Reloading a page gives a 404 error

The HTTP server has to return the `index.html` file for all the addresses that do not match an existing file. See [how to configure the web server](./deploy.md#web-server).

## Changes in the configuration are ignored

- Open `assets/configuration/default.toml` in the browser, from the address of the application, to see the file which is actually used. Clear the cache of the browser if this file is outdated.
- Look for warnings in the browser console: settings which are not recognized are listed there, then ignored.
- With Docker, the file is copied when the container starts: restart it after a change. The `GN4_API_URL` and `PROXY_PATH` environment variables are ignored when a custom configuration file is used.
- `[[map_layer]]` sections are only used if there is also a `[map]` section. Similarly, `[[search_preset]]` and `[[custom_filter]]` sections need a `[search]` section. These sections can be empty.

## The catalog does not load

Check the `geonetwork4_api_url` setting first. It must point to the API and not to the home page of GeoNetwork, e.g. `/geonetwork/srv/api`.

If GeoNetwork is on another domain than the application, the console may show errors mentioning _CORS_ or _Cross-Origin_. GeoNetwork then has to [allow requests from this domain](./deploy.md#authentication). Serving both from the same domain is simpler, and it is required for authenticated users.

## Some layers, previews or downloads fail

Data often comes from external servers that do not allow being accessed from another domain: the console shows errors mentioning _CORS_. Two solutions exist:

- enable CORS on the server providing the data, if you manage it;
- set up a proxy and [declare it using `proxy_path`](./run.md#proxy).

## Users are not recognized, or get 403 errors

- The user is logged in to GeoNetwork but not in the application, or cannot save anything: see [authentication](./deploy.md#authentication), especially the part about XSRF protection.
- The login link leads to a page that does not exist: the default one expects GeoNetwork to be available under `/geonetwork`. Set [`login_url`](./configure.md#global) otherwise.

See also [this question of the FAQ](./faq.md).

## The quality score is missing in search results, or formats are hard to read

These depend on ElasticSearch pipelines, which are lost each time the GeoNetwork index is deleted and created again. [Register them again](./deploy.md#improved-search-fields), then reindex the catalog.

## Finding which text to translate

Add `?debugTranslations=true` to the address of the page to display the translation keys instead of the texts. These keys can then be used in [the configuration file](./configure.md#translations-xy).

## Getting help

If the issue is still there, check the [prerequisites](./prerequisites.md): some versions of GeoNetwork have known issues. Then ask for help through [one of the community channels](./introduction.md#communication), indicating the versions of GeoNetwork-UI and GeoNetwork as well as the errors shown in the browser console.
