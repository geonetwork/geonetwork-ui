---
outline: deep
---

# Web components

This page explains how to build the [Web Components](../guide/webcomponents.md) and how to create a new one.

They are published through an Angular application hosted in the [`apps/webcomponents`](https://github.com/geonetwork/geonetwork-ui/tree/main/apps/webcomponents) folder. The only difference with other applications is that its components are registered as custom elements, each one encapsulated with its styles in a shadow DOM.

## Build

Two static JS files can be built from the `webcomponents` project:

- `gn-wc.js` contains all web components in GeoNetwork-UI
- `gn-standalone-search.js` contains the [Standalone Search](../guide/standalone-search.md) only

To build both artifacts in the `dist` folder:

```bash
npm install
npm run build:webcomponents
```

## Development

Both files mentioned above can be built in dev mode, which means:

- they will be rebuilt continuously when the source code changes
- they will not be minified and thus easier to debug

To start this dev mode:

```bash
npm run dev:webcomponents
```

::: info
This command requires the `inotify` tool to be present on the system. If it's not the case, run the following command:

```bash
sudo apt-get install inotify-tools
```

:::

Then the Web Components can be tested on the docs like so:

```bash
npm run docs:dev
```

And then navigate to http://localhost:5173/webcomponents/

## End-to-end tests

The tests use the demo pages of the documentation, and a local GeoNetwork instead of the catalogs used by these pages.

1. Start the [support services](./dev-environment.md)
2. Build the Web Components, then start the documentation website with `npm run docs:dev`
3. Run `npx nx e2e webcomponents --watch`

## Create a new Web Component

1. Create a folder in [`apps/webcomponents/src/app/components`](https://github.com/geonetwork/geonetwork-ui/tree/main/apps/webcomponents/src/app/components). Its name is the one of the custom element, and must start with `gn-`.
2. Create a component in this folder. It has to extend `BaseComponent`, which handles the [common attributes](../guide/webcomponents.md#common-attributes):

   ```typescript
   @Component({
     selector: 'wc-gn-my-component',
     templateUrl: './gn-my-component.component.html',
     styleUrls: ['./gn-my-component.component.css'],
     changeDetection: ChangeDetectionStrategy.OnPush,
     encapsulation: ViewEncapsulation.ShadowDom,
     providers: [DefaultProviders],
     standalone: false,
   })
   export class GnMyComponent extends BaseComponent {
     @Input() myAttribute: string // this will be the `my-attribute` attribute
   }
   ```

3. Import the styles of GeoNetwork-UI in the CSS file of the component:

   ```css
   @import '../../../styles.css';
   ```

4. In [`webcomponents.module.ts`](https://github.com/geonetwork/geonetwork-ui/blob/main/apps/webcomponents/src/app/webcomponents.module.ts), add the component to the `declarations` and to the `CUSTOM_ELEMENTS` array, along with the name of the custom element.
5. Add an example named `gn-my-component.sample.html`: it is automatically added to [the live showcase](../webcomponents/).
6. Describe its attributes in [the user guide](../guide/webcomponents.md).

## Handle attributes

`BaseComponent` offers two methods which can be overridden. Do not forget to call the original ones.

- `init()` is called once, when `api-url` is available. The API cannot be called before that: do not use the constructor.
- `changes()` is called each time an attribute changes afterwards.

```typescript
init(): void {
  super.init()
  this.doSearch()
}

changes(): void {
  super.changes()
  this.doSearch()
}

private doSearch() {
  this.facade.setSearch({ pageSize: parseInt(this.size), currentPage: 0 })
}
```

All attribute values are strings when they are written in the HTML page: convert them if needed.

If the component is not updated once data is received, call `detectChanges()`:

```typescript
private changeDetector = inject(ChangeDetectorRef)

async init() {
  super.init()
  this.link = await this.getRecordLink(this.datasetId, [LinkUsage.DATA])
  this.changeDetector.detectChanges()
}
```
