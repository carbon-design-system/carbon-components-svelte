---
description: ThemeGrid renders the same content in every Carbon theme at once, to compare a component's colors, borders and states.
---

## Basic

Put a component in `ThemeGrid` to see it in all five themes, side by side. Each theme is a [ThemeZone](/components/ThemeZone), so the page keeps its own theme. The themes wrap when they get narrower than `minWidth`, 15rem by default.

Use it on a page of your own components, or as one page for visual tests. It is not for an app's screens.

`ThemeGrid` needs `all.css`, which declares every theme as CSS custom properties.

```js
import "carbon-components-svelte/css/all.css";
```

<FileSource src="/framed/ThemeGrid/ThemeGrid" />

## Themes

Set `themes` to pick the themes and their order.

<FileSource src="/framed/ThemeGrid/ThemeGridThemes" />

## Surfaces

A component also sits on tiles, panels and fields. Set `surfaces` to repeat the content on each of them: `"background"`, `"layer-01"` to `"layer-03"`, and `"field-01"` to `"field-03"`. As in a [Layer](/components/Layer), fields and borders in the content take the colors of their level.

<FileSource src="/framed/ThemeGrid/ThemeGridSurfaces" />

## Different content per theme

The slot gives the `theme` and the `surface`, such as to read a value from the [token data](/components/Theme#token-data).

<FileSource src="/framed/ThemeGrid/ThemeGridSlot" />
