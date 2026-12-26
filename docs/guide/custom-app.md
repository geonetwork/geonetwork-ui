---
outline: deep
---

# Creating a Custom application based on GeoNetwork-UI

An important principle when looking to use GeoNetwork-UI is: **do not fork it!**

Forking is tempting because it allows customizing things right away and easily, but it has many drawbacks: difficulties for keeping the forked repository in sync,
fewer contributions being brought upstream, breaking changes and compatibility issues.

If you want to create your own application using GeoNetwork-UI functionalities, you should **create a Custom Application** as described in this guide.

### Creating a Custom Application

In order to discourage forking, GeoNetwork-UI is made to be publishable as an [NPM package](https://www.npmjs.com/package/geonetwork-ui). This means that
**a Custom Application should be a separate project in a separate repository**, and that it should simply list
GeoNetwork-UI as a regular dependency. No forking, no git submodules, just NPM.

This also means that whenever new functionalities from GeoNetwork-UI are needed the version of the dependency can be
bumped accordingly.

The [migration guide](./migration) lists what to change in the application when the version is bumped.

## What does the NPM package for GeoNetwork-UI contain?

The [`geonetwork-ui` NPM package](https://www.npmjs.com/package/geonetwork-ui) contains:

- all the libraries in the `libs` folder
- all translations
- various configuration files (explained later)

The package _does not_ contain:

- applications (Datahub, etc.)
- unit and E2E tests
- docker composition
- documentation
- anything related to [NX](https://nx.dev/)

## What is the NPM package compatible with?

The NPM package is compiled as a single Angular Library with the so-called [partial-Ivy mode](https://angular.io/guide/angular-compiler-options#compilationmode), which means that
it is not tied to one exact Angular version. **The current version of the package requires Angular 22.**

The [package.json](https://github.com/geonetwork/geonetwork-ui/tree/main/package/package.json) file of the NPM package lists Angular libraries as peer dependencies, along with a range of versions that indicate what can be
expected in terms of compatibility with Angular.

Please note that **the GeoNetwork-UI package only requires a basic Angular application to run!**

## How to set up a Custom Application

Setting up a Custom Application requires precisely following several steps.

### Step 1: Create an application with Angular

This can be done in several ways, see for instance [Angular Setup Guide](https://angular.dev/tools/cli/setup-local).

::: tip
GeoNetwork-UI as an NPM package is **not compatible with Server-Side Rendering!** use the `--ssr false` flag
:::

::: tip
If using a **standalone app**, all the providers usually defined in the app module of a non-standalone app should be instead provided in the `ApplicationConfig` given to `bootstrapApplication`.
:::

### Step 2: Enable Zone.js

Since version 21, Angular creates _zoneless_ applications by default. GeoNetwork-UI still relies on [Zone.js](https://angular.dev/guide/zoneless) for change detection:
without it, some components will not refresh when their data changes.

Install it:

```shell
npm install --save zone.js
```

Load it in the `build` options of the `angular.json` file:

```json
"options": {
  // ...
  "polyfills": ["zone.js"]
}
```

Then provide it when starting the application:

```ts
import { provideZoneChangeDetection } from '@angular/core'

bootstrapApplication(AppComponent, {
  providers: [
    provideZoneChangeDetection(),
    // ...
  ],
})
```

### Step 3: Adjust the Typescript configuration

Some dependencies of GeoNetwork-UI will trigger an error by the Angular compiler. To suppress these errors, add
the following settings to the `tsconfig.json` file at the root of your project:

```json
{
  "compilerOptions": {
    // ...
    "skipLibCheck": true
  }
}
```

### Step 4: Adjust the Angular configuration (for GeoNetwork-UI dev, optional)

Add the following settings to the `angular.json` file at the root of your project:

```json
  // ...
  "architect": {
    "build": {
      // ...
      "configurations": {
        "production": {
          // ..
        },
        "development": {
          // ..
          "preserveSymlinks": true,
        }
      },
      "defaultConfiguration": "production"
    },
  }
```

The `preserveSymlinks` setting is important if you're working in dev mode and use a symbolic link to point
to a dev build of GeoNetwork-UI.

### Step 5: Install Tailwind 3

[Tailwind CSS](https://v3.tailwindcss.com/) is used for styling across the whole of GeoNetwork-UI, and is a mandatory dependency.

To install and initialize it:

```shell
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init
```

Note that this is taken from the Tailwind CSS setup guide.

Then, adjust the `tailwind.config.js` file like so:

```js
const baseConfig = require('geonetwork-ui/tailwind.base.config.js')

/** @type {import('tailwindcss').Config} */
export default {
  ...baseConfig,
  content: ['./node_modules/geonetwork-ui/**/*.mjs', './src/**/*.{html,ts}'],
}
```

Here we are inheriting from the GeoNetwork-UI base Tailwind config, which provides many essential things like theme colors etc.

### Step 6: Install other mandatory dependencies

[Angular Material](https://material.angular.io/) and [ngx-translate](https://github.com/ngx-translate/core) are other dependencies essential for many GeoNetwork-UI components. To install them:

```shell
npm install --save \
  @angular/material \
  @angular/material-date-fns-adapter \
  @angular/cdk \
  @ngrx/component \
  @ngrx/effects \
  @ngrx/router-store \
  @ngrx/store \
  @ngrx/store-devtools \
  @ngrx/operators \
  @ngx-translate/core \
  @ngx-translate/http-loader
```

### Step 7: Install the `geonetwork-ui` package

Run:

```shell
npm install --save geonetwork-ui
```

### Step 8: Include the GeoNetwork-UI stylesheet

GeoNetwork-UI comes with its own stylesheet, which you should include at the top of your application `style.css` file like so:

```css
@import 'geonetwork-ui/style.css';
```

### Step 9: Initialize the color theme

GeoNetwork-UI lets users define their own theme based on primary and secondary colors for instance. By default, no theme is specified
so UI components might not render properly. To define a theme, call the following function on the application module (or standalone component) constructor:

```ts
export class AppModule {
  constructor() {
    // change colors as you see fit!
    ThemeService.applyCssVariables('#e73f51', '#c2e9dc', '#212029', '#fdfbff')
  }
}
```

### That's it! 🎉

Congratulations, you should be able to use components and services from GeoNetwork-UI now. Try adding `<gn-ui-button>` to your
HTML template, and your IDE should offer you to import the required dependencies in your application module.

In case things do not work out properly, please be so kind as to [open an issue on GitHub](https://github.com/geonetwork/geonetwork-ui/issues/new) so the project team can work on improving this workflow. Thank you!

As an illustration, a working Custom Application can be found in this repository: https://github.com/jahow/geonetwork-ui-custom-app
Note that this is not guaranteed to be maintained in the long run.

## Loading GeoNetwork-UI translations alongside your own

The NPM package ships the GeoNetwork-UI translations in `geonetwork-ui/translations/*.json`. A Custom Application usually has its own translations too, so the two sets need to be merged at runtime. This avoids duplicating GeoNetwork-UI keys in your own translation files, and gives you every language supported by GeoNetwork-UI for free.

### Copy the translations to the assets at build time

In `angular.json`, add an entry to the `assets` of the build target so that the GeoNetwork-UI translations are copied next to your own:

```json
"assets": [
  {
    "glob": "**/*",
    "input": "translations",
    "output": "assets/i18n/"
  },
  {
    "glob": "*.json",
    "input": "node_modules/geonetwork-ui/translations",
    "output": "assets/i18n/gn-ui/"
  }
]
```

### Write a custom `TranslateLoader`

The loader fetches both files and merges them, with the application's values taking precedence over GeoNetwork-UI's. `dropEmptyTranslations` removes keys with empty values, so that an untranslated key falls back to the other set (or to the default language) instead of showing a blank string:

```ts
import { HttpClient } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import { TranslateLoader, TranslationObject } from '@ngx-translate/core'
import { dropEmptyTranslations } from 'geonetwork-ui'
import { forkJoin, map, Observable } from 'rxjs'

@Injectable()
export class CustomAppTranslateLoader implements TranslateLoader {
  private http = inject(HttpClient)

  getTranslation(lang: string): Observable<TranslationObject> {
    const baseLang = lang.substring(0, 2)
    return forkJoin([this.http.get(`./assets/i18n/gn-ui/${baseLang}.json`), this.http.get(`./assets/i18n/${baseLang}.json`)]).pipe(
      map(([gnUi, app]) => ({
        ...dropEmptyTranslations(gnUi),
        ...dropEmptyTranslations(app),
      }))
    )
  }
}
```

### Provide the loader

Keep the default GeoNetwork-UI translation config (which notably sets up the MessageFormat compiler) and only replace its loader:

```ts
import { provideHttpClient, withXhr } from '@angular/common/http'
import { TranslateLoader } from '@ngx-translate/core'
import { provideI18n, TRANSLATE_DEFAULT_CONFIG } from 'geonetwork-ui'

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withXhr()),
    provideI18n({
      ...TRANSLATE_DEFAULT_CONFIG,
      loader: { provide: TranslateLoader, useClass: CustomAppTranslateLoader },
    }),
    // ...
  ],
}
```

Since version 22, Angular sends requests with `fetch` by default. `withXhr()` is needed to show the progress of file uploads.

### Overriding GeoNetwork-UI translations

Since the application's values win, overriding a GeoNetwork-UI text is just a matter of marking its key with `marker()` in your code, so that `ngx-translate-extract` adds it to your own translation files, and then setting the new value there. Note that such an override applies everywhere in the application.

## Using the NPM package in development mode

When developing in parallel on GeoNetwork-UI and a Custom Application, the following guidelines should be followed:

- A tool such as [yalc](https://github.com/wclr/yalc) is recommended to make a link between the Custom Application and GeoNetwork-UI
  - [`npm link`](https://docs.npmjs.com/cli/v9/commands/npm-link) or `npm install <path/to/package/dist>` can also be used, but it will require including the [`--install-links` flag for `npm install`](https://docs.npmjs.com/cli/v8/commands/npm-install#install-links), otherwise _transitive dependencies will not be installed!_
- Having live reload on changes made in a dependency (such as GeoNetwork-UI) is really hard to achieve with Angular; usually, changes in GeoNetwork-UI will only be reflected after a browser refresh
- To make sure that changes in GeoNetwork-UI are correctly reflected, it might be necessary to disable the Angular cache in `.angular` altogether; see https://angular.io/cli/cache for how to do this
