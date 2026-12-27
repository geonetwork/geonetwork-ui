---
outline: deep
---

# Theming

The look of the Datahub and of the Metadata Editor can be adapted to your organization without changing their code: colors, fonts, header, favicon and texts are all part of the [configuration file](./configure.md#theme).

```toml
[theme]
primary_color = "#c82850"
secondary_color = "#001638"
main_color = "#555"
background_color = "#fdfbff"
header_background = "center /cover url('assets/img/my_header.webp')"
header_foreground_color = "white"
main_font = "'Open Sans', sans-serif"
title_font = "'Permanent Marker', cursive"
fonts_stylesheet_url = "assets/css/my-fonts.css"
favicon = "assets/img/my-favicon.ico"
```

## Colors

Only four colors are needed. All the others are derived from them:

| Setting            | Used for                                          | Derived colors                              |
| ------------------ | ------------------------------------------------- | ------------------------------------------- |
| `primary_color`    | Links, main buttons, badges, highlighted elements | 3 lighter and 3 darker variants             |
| `secondary_color`  | Secondary buttons and elements                    | 3 lighter and 3 darker variants             |
| `main_color`       | Text                                              | Grays, by mixing it with `background_color` |
| `background_color` | Background of the page                            | Grays, by mixing it with `main_color`       |

### Choosing readable colors

The derived colors are computed without checking that they are readable. To meet the [WCAG AA](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) contrast requirements, choose the colors as follows:

- `main_color`: a contrast ratio of at least 7:1 with white. The grays used for secondary texts are lighter than this color, so a ratio of 4.5:1 is not enough.
- `primary_color`: at least 4.5:1 with white, since it is used both for text on a light background and as a background for white text. Bright colors such as orange, yellow or light green do not meet this requirement: `#f39200` only reaches 2.35:1. If your brand color is one of these, use a darker version of it.
- `secondary_color`: at least 4.5:1 with white, as it is also used behind white text.
- `background_color`: as close to white as possible.
- `header_foreground_color`: at least 4.5:1 with the header background. If the background is an image, check the lightest area behind the text.

A tool such as the [WebAIM contrast checker](https://webaim.org/resources/contrastchecker/) gives the ratio between two colors.

## Fonts

`main_font` is used for the body of the pages and `title_font` for the titles. The default fonts are bundled with the applications:

| Application     | Main font | Title font |
| --------------- | --------- | ---------- |
| Datahub         | Rubik     | Readex Pro |
| Metadata Editor | Inter     | Petrona    |

To use other fonts, set `fonts_stylesheet_url` as well: this stylesheet has to contain the `@font-face` rules of your fonts. It replaces the default one, so if you only change one of the two fonts, the stylesheet must also declare the other.

::: warning
Loading fonts from a third-party service [might have GDPR implications](./configure.md#theme). Hosting them along with the application avoids this.
:::

## Images

The header background, the placeholder of missing thumbnails and the favicon can point to any URL, or to a file added to the application. With Docker, files are added by [mounting a folder of custom assets](./run.md#adding-custom-assets-to-the-docker-container); a file mounted as `/assets/img/my_header.webp` is then available as `assets/img/my_header.webp`.

`header_background` accepts any value of the [CSS `background` property](https://developer.mozilla.org/en-US/docs/Web/CSS/background): an image, a color or a gradient.

## Texts

Any text of the interface can be replaced using the [`[translations.xy]` sections](./configure.md#translations-xy). Texts which have a key ending with `.html`, such as the title of the Datahub home page, can also contain HTML.

## Other cases

- **Web Components** do not read the configuration file. Their colors and fonts are set with attributes: `primary-color`, `secondary-color`, `main-color`, `background-color`, `main-font` and `title-font`. The exception is `gn-datahub`, which relies on a configuration file given with `config-url`.
- **Custom applications** call `ThemeService.applyCssVariables()` when starting, see [the corresponding guide](./custom-app.md).
- **Components** rely on the theme through Tailwind classes and CSS variables, as described in the [styling guidelines](../developers/styling-guide.md#theme-based-styling).
