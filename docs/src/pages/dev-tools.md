---
title: Dev tools
layout: guide
description: Show your own components in every Carbon theme at once, and check all five themes with one visual test.
---

`carbon-components-svelte/devtools` holds tools for the people who build with the library. Use them on a page that shows your own components, and in visual tests. They are not for an app's screens, so the package root and the theme stylesheets leave them out.

## ThemeGrid

`ThemeGrid` renders its content once per theme, side by side, to compare a component's colors, borders and states. One screenshot of it is a visual test of all five themes.

It needs `all.css`, which declares every theme as CSS custom properties, and its own stylesheet.

```js
import "carbon-components-svelte/css/all.css";
import "carbon-components-svelte/css/devtools.css";
```

Each theme is a [ThemeZone](/components/ThemeZone), so the page keeps its own theme. The themes wrap when they get narrower than `minWidth`.

<FileSource src="/framed/DevTools/ThemeGrid" />

| Prop | Default | Use |
| :--- | :--- | :--- |
| `themes` | All five | The themes to show, in order |
| `surfaces` | `["background"]` | The surfaces to show in each theme (see [Surfaces](#surfaces)) |
| `minWidth` | `"15rem"` | The narrowest that a theme gets before the themes wrap |

### Themes

Set `themes` to pick the themes and their order.

<FileSource src="/framed/DevTools/ThemeGridThemes" />

### Surfaces

A component also sits on tiles, panels and fields. Set `surfaces` to repeat the content on each of them: `"background"`, `"layer-01"` to `"layer-03"`, and `"field-01"` to `"field-03"`.

Each surface is painted with the token it is named after, and its content takes the tokens one level up, as in a [Layer](/components/Layer): a field on `layer-01` is a `field-02`. Carbon has three levels, so content on `layer-03` and `field-03` stays at the third.

Each surface shows the name of its token, unless the page is the only one. A surface is in line across the themes, also when its content is higher in one of them.

<FileSource src="/framed/DevTools/ThemeGridSurfaces" />

### Theme, surface and id

The content is rendered once per theme and surface. Ids that components generate differ in each copy. For an `id` or a `name` of your own, start with the slot's `id`: radio buttons that share a `name` are one group on the whole page.

The slot also gives the `theme` and the `surface`, such as to read a value from the [token data](/components/Theme#token-data).

<FileSource src="/framed/DevTools/ThemeGridSlot" />
