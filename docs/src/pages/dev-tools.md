---
title: Dev tools
layout: guide
description: Show your own components in every Carbon theme at once, check a page for faults, and read which Carbon tokens an element uses.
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

## audit

`audit()` checks the page as it is now and returns what it finds, as data. It looks at what your app adds: your own elements, and your css on a library component.

```js
import { audit } from "carbon-components-svelte/devtools";

const { findings, notChecked } = audit();
// findings[0]
// {
//   check: "color",
//   severity: "warning",
//   selector: ".card > p",
//   message: "The text color doesn't follow the theme.",
//   value: "#525252",
//   expected: "#525252",
//   token: "text-secondary",
//   fix: "color: var(--cds-text-secondary)",
//   rule: ".card p",
//   related: null,
//   count: 3
// }
```

<FileSource src="/framed/DevTools/Audit" />

| `check` | Finds | Severity |
| :--- | :--- | :--- |
| `"contrast"` | Text with too little contrast, by WCAG AA | `"error"` |
| `"target"` | A control smaller than 24px with another one too close, by WCAG 2.5.8 | `"error"` |
| `"overflow"` | The element that makes the page scroll sideways, and text that is cut off | `"error"`, `"warning"` |
| `"spacing"` | Margin, padding and gaps that aren't on the spacing scale | `"warning"` |
| `"type"` | Text with a size and a line height that are no type style | `"warning"` |
| `"color"` | Colors of text, backgrounds and borders that don't come from a token | `"warning"` |

| Key | Value |
| :--- | :--- |
| `value`, `expected` | What the page has, and what it should have |
| `token` | The token with that value, or the closest one |
| `fix` | The line of css to copy, or `null` if there isn't exactly one |
| `rule` | The selector of the css rule to change, or `"[style]"` for a `style` attribute |
| `related` | For `"target"`, the selector of the other control |
| `count` | How many elements have the same fault from the same rule. The finding is about the first |
| `selector`, `element` | The element. JSON keeps `selector` and leaves `element` out |

`notChecked` lists what no check can answer, each with its `reason` and `count`: text on a `"picture"`, text with `"opacity"`, a `"stylesheet"` of another origin, `"forced-colors"`, and what is in a `"shadow"` root or a `"frame"`. No findings means that all is well only if it is empty too. Colors of `::before` and `::after` aren't checked either.

| Option | Default | Use |
| :--- | :--- | :--- |
| `checks` | All six | The checks to run |
| `scope` | `document.body` | The part of the page to check |
| `ignore` | None | A selector for what to leave out, such as a brand mark or color swatches, which are data |
| `carbon` | `false` | Check the library's own parts too. Their findings are `"info"`, and some colors there are no token on purpose |
| `targetSize` | `24` | The smallest control, in pixels |

A rule that names only the library's own classes, such as `.bx--btn`, counts as the library's, also in your css. Give such a rule a class of your own.

### In a test

A test of a page can fail on any finding. Open what the page hides first, such as a menu, since `audit()` sees only what shows.

```js
import { audit } from "carbon-components-svelte/devtools";

// In a page that only your tests open.
window.audit = audit;
```

```js
test("uses Carbon's tokens", async ({ page }) => {
  await page.goto("/settings");
  const { findings } = await page.evaluate(() => window.audit());
  expect(findings).toEqual([]);
});
```
