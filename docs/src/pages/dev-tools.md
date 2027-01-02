---
title: Dev tools
layout: guide
description: Show your own components in every Carbon theme at once, and read which Carbon tokens an element uses.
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

## inspect

`inspect(element)` returns what an element looks like in Carbon's tokens, as data: its spacing, type, colors and contrast. It draws nothing and needs no stylesheet of its own.

```js
import { inspect } from "carbon-components-svelte/devtools";

const { color } = inspect(document.querySelector(".card p"));
// {
//   value: "#525252",
//   token: null,
//   source: "value",
//   nearest: { token: "text-secondary", value: "#525252" },
//   rule: ".card p"
// }
```

The text above has the color of `text-secondary`, but its css has a hex. It would stay dark in a dark theme. `source` tells the two apart:

| `source` | Meaning |
| :--- | :--- |
| `"token"` | The css uses `token`, directly or through a variable of your own |
| `"value"` | The css has the value of a token by hand. `nearest` names that token |
| `"none"` | No token has this value, such as 15px. `nearest` is the closest one, here `spacing-05`, and its value |

`nearest` is `null` for a length up to 1px, such as a line, and for a color mixed from a token.

`rule` is the selector of the css rule that sets the value, or `"[style]"` for a `style` attribute. It is `null` if there is none, or if it is in a stylesheet of another origin.

<FileSource src="/framed/DevTools/Inspect" />

| Key | Value |
| :--- | :--- |
| `selector` | A selector that finds only this element |
| `owner` | `"app"`, or `"carbon"` for a part of a library component |
| `rect` | `x`, `y`, `width` and `height` in the window |
| `margin`, `padding` | `top`, `right`, `bottom` and `left` |
| `gap` | `row` and `column` of a flex or grid container |
| `type` | The type style, with `size`, `lineHeight` and `weight` |
| `color` | The color of the text |
| `background` | The color behind the element, and in `from` the element that has it |
| `border` | The color of each side that has a line |
| `contrast` | `ratio`, `needed` and `passes`, by WCAG AA |

`type`, `color` and `contrast` are `null` for an element without text of its own. `contrast` is also `null` where the color behind the text isn't known: on a picture or a gradient, and for text that is transparent or has `opacity`. WCAG exempts a disabled control, so it has none either.

### In the browser's console

Put the function on `window` while you develop. Then select an element in the browser's inspector, where `$0` stands for it.

```js
import { inspect } from "carbon-components-svelte/devtools";

if (import.meta.env.DEV) window.inspect = inspect;
```

```js
inspect($0);
```

To learn which token a color uses, `inspect` gives each token another color for a moment. Nothing of it shows, but a transition that runs at that moment goes to its end.
