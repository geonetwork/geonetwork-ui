---
outline: deep
---

# GeoNetwork-UI applications deployment guide

This guide will offer you indications and advices for successfully deploying one or several GeoNetwork-UI applications in your infrastructure.

::: tip

Before diving into this guide, please refer yourself to the [prerequisites](./prerequisites.md) page to make sure your environment is ready for deploying GeoNetwork-UI applications, and to the [run guide](./run.md) to have a basic understanding on how GeoNetwork-UI applications are run.

:::

## Web Server

Geonetwork-UI applications are using **path-based routing strategy**. This means than an application deployed on `https://my.host.org/apps/<app-name>` can handle routes such as:

- `/apps/<app-name>/records/all`
- `/apps/<app-name>/settings`
- `/apps/<app-name>/search?q=road`

All these routes should in reality end up pointing to `/apps/<app-name>/index.html`, the rest of the path being interpreted by Angular.

This requires the relevant HTTP server to have a specific configuration for this to work (otherwise 404 errors will happen very often).

The configuration must essentially let the HTTP server know that if a required resource is not available, the request must be redirected to the application `index.html` file.

The docker images already include this configuration, as well as the cache and compression rules described below.

### NGINX

The following example serves an application on `https://www.example.com/datahub/`, with its files in the `/var/www/datahub` directory:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name www.example.com;
    root /var/www;

    gzip on;
    gzip_comp_level 6;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_vary on;
    # also compress when this server is behind another one (reverse proxy, CDN...)
    gzip_proxied any;
    gzip_http_version 1.0;

    location /datahub/ {
        try_files $uri $uri/ /datahub/index.html;
        add_header Cache-Control "no-cache";
    }

    # files named after their content, such as main-5FN4YML6.js
    location ~ "^/datahub/[^/]+-[\w-]{8}\.(js|css)$" {
        add_header Cache-Control "max-age=31536000, immutable";
    }
}
```

For an application served at the root of a domain, set `root` to the directory of the application and remove `/datahub` from the paths.

### Apache

For Apache, you first need to activate the rewrite module :

```bash
a2enmod rewrite
systemctl restart apache2
```

Then there are two options available. You can either add the following lines in an `.htaccess` file alongside the application `index.html` file, or in a directory rule inside your `httpd.conf`:

```bash
RewriteEngine On
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -f [OR]
RewriteCond %{DOCUMENT_ROOT}%{REQUEST_URI} -d
RewriteRule ^ - [L]
RewriteRule ^ /datahub/index.html
```

Replace `/datahub/index.html` with the path of the application. The `.htaccess` file is only read if [`AllowOverride`](https://httpd.apache.org/docs/2.4/mod/core.html#allowoverride) allows it for this directory.

### Cache and compression

Whatever the HTTP server is, the following rules are recommended:

- **Compress** the JavaScript, CSS, JSON and SVG files: the main script of the Datahub is more than three times smaller once compressed.
- **Files with a hash in their name** at the root of the application (such as `main-5FN4YML6.js`) never change: they can be cached for one year, with `Cache-Control: max-age=31536000, immutable`.
- **All other files**, and most importantly `index.html` and `assets/configuration/default.toml`, keep the same name when their content changes: use `Cache-Control: no-cache`, so that browsers always check whether they have a new version. Otherwise, users may still see the previous version of the application, or its previous configuration, after an update.

## Authentication

GeoNetwork-UI applications rely on the GeoNetwork authentication mechanism. This means that if the user is authenticated in GeoNetwork, they will have access to authenticated features in the corresponding GeoNetwork-UI apps.

There are a few caveats, depending on the deployment scenario:

::: details :relieved: GeoNetwork and GeoNetwork-UI are deployed on the same host

> e.g. https://my.host/geonetwork and https://my.host/datahub

In this scenario, requests from the GeoNetwork-UI app to GeoNetwork are _not_ [cross-origin requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS#what_requests_use_cors), so CORS rules do not apply.

GeoNetwork has an XSRF protection by default, which _will_ make authenticated requests fail unless the following is done:

- either make sure that the XSRF cookies sent by GeoNetwork have a `path` value of `/`; this is typically done like so in GeoNetwork:

  ```diff
  --- a/web/src/main/webapp/WEB-INF/config-security/config-security-core.xml
  +++ b/web/src/main/webapp/WEB-INF/config-security/config-security-core.xml
  @@ -361,6 +361,7 @@
     <bean class="org.fao.geonet.security.web.csrf.CookieCsrfTokenRepository"
           id="csrfTokenRepository">
       <property name="cookieHttpOnly" value="false"/>
  +    <property name="cookiePath" value="/"/>
     </bean>
  ```

  Also make sure that the GeoNetwork API URL used by the application is _not_ an absolute URL; a relative URL should be enough in that scenario:

  ```diff
  --- a/conf/default.toml
  +++ b/conf/default.toml
  @@ -5,7 +5,7 @@
  [global]
  -geonetwork4_api_url = "https://my.host/geonetwork/srv/api"
  +geonetwork4_api_url = "/geonetwork/srv/api"
  ```

- or disable the XSRF protection selectively for non-critical endpoints of GeoNetwork, e.g. https://my.host/geonetwork/srv/api/userSelections for marking records as favorites; this is typically done like so in GeoNetwork:

  ```diff
  --- a/web/src/main/webapp/WEB-INF/config-security/config-security-core.xml
  +++ b/web/src/main/webapp/WEB-INF/config-security/config-security-core.xml
  @@ -374,6 +374,9 @@
           <value>/[a-zA-Z0-9_\-]+/[a-z]{2,3}/csw!?.*</value>
           <value>/[a-zA-Z0-9_\-]+/api/search/.*</value>
           <value>/[a-zA-Z0-9_\-]+/api/site</value>
  +        <value>/[a-zA-Z0-9_\-]+/api/userselections.*</value>
         </set>
       </constructor-arg>
     </bean>
  ```

  ::: warning
  Please do this responsibly as this could have security implications!
  :::

::: details :sweat: GeoNetwork and GeoNetwork-UI are <u>not</u> deployed on the same host

> e.g. https://my.host/geonetwork and https://another.org/datahub

In this scenario, even if CORS settings are correctly set up on GeoNetwork side, most authenticated request will probably fail because by default they are not sent with the [`withCredentials: true`](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/withCredentials) option.

As such, **authenticated requests are not yet supported in GeoNetwork-UI in the case of a cross-origin deployment**; non-authenticated requests (e.g. public search) should still work provided CORS settings were correctly set up on the GeoNetwork side (see [CORS response headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS#the_http_response_headers)).

Lastly, even if authenticated requests were cleared regarding CORS rules, it would still be needed to disable the XSRF mechanism for the endpoints that GeoNetwork-UI relies on; XSRF protections works by making the client read the content of an HTTP cookie, and that is forbidden in a cross-origin context

:::

## Improved search fields

ElasticSearch offers the possibility to preprocess the records of a catalog, and this can be leveraged to **improve the search experience in GeoNetwork-UI**. This is done by registering so-called [ingest pipelines](https://www.elastic.co/guide/en/elasticsearch/reference/7.17/ingest.html).

GeoNetwork-UI provides several pipelines, for instance:

- [Metadata Quality](../guide/metadata-quality.md) score
- Show better, human-readable data formats

The two options for registering the pipelines are explained below.

::: tip
Once pipelines are registered, the GeoNetwork catalog should be fully reindexed again.
:::

::: warning
**Please note that destroying and recreating the GeoNetwork index _will_ disable the pipelines!** These should simply be registered again afterward.
:::

### Option A: Executing a Node script

This will require having `node` installed on the device, as well as a direct HTTP access to the ElasticSearch instance (i.e. not just access to the GeoNetwork API).

First clone the GeoNetwork-UI repository and install the dependencies of the tools:

```shell
git clone https://github.com/geonetwork/geonetwork-ui.git
cd geonetwork-ui/tools
npm ci
```

Then run the following script with the appropriate options:

```shell
node pipelines/register-es-pipelines.js register --host=http://localhost:9200
```

The `--host` option is used to point to the ElasticSearch instance.
If ElasticSearch is secured, `--username` and `--password` can be used to pass HTTP Authentication.
Additionally, the `--records-index` option can be used if the index containing the metadata records is not called `gn-records`.

### Option B: Running a docker image

A docker image called `geonetwork/geonetwork-ui-tools-pipelines` can be used to register pipelines automatically on startup.

To run it:

```shell
docker run --rm --env ES_HOST=http://localhost:9200 --network host geonetwork/geonetwork-ui-tools-pipelines
```

Here the `ES_HOST` environment variable is used to point to the ElasticSearch instance. Note that this host will be used _from inside the docker container_, so to access an instance on `localhost` the `--network host` option is also required.

If ElasticSearch is secured, the `ES_USERNAME` and `ES_PASSWORD` environment variables can be used to pass HTTP Authentication.
The `RECORDS_INDEX` environment variable can be used to specify a different index name if it is not called `gn-records`.

## Enabling user feedbacks

The [Datahub](../apps/datahub) application lets users post feedbacks (comments) on the records of the catalog. This feature has to be enabled in GeoNetwork first:

1. Log in to GeoNetwork with an administrator account
2. Go to administration > settings > system settings  
   e.g. http://localhost:8080/geonetwork/srv/fre/admin.console#/settings/system
3. In "User feedback" section, check "Enable feedback"
4. **only for GeoNetwork version 4.2.5 and below**:
   the user feedbacks API will fail if a SMTP host is not properly configured; this is done in the "Feedback" section, option "SMTP Host"; _this does not need to be a valid host, as long as it's not empty_
5. Click on the "Save settings" button in the top right corner of that page
