---
components: ["Theme"]
description: Theme provides dynamic client-side theming using CSS variables, with five built-in themes and custom token overrides.
keywords: ["dark mode", "light mode"]
---

<script>
</script>

## Setup

Theme supports five built-in themes and custom token overrides. Import `all.css` for dynamic theming, which uses [CSS variables](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties).

```css
import "carbon-components-svelte/css/all.css";
```

`Theme` sets the theme for the whole page. To theme one part of it, such as a sidebar, use [ThemeZone](/components/ThemeZone).

The theme stylesheets load IBM Plex from IBM's CDN. To self-host it or use another font, see [Fonts](/fonts).

## Basic

Create a basic theme component that can be controlled programmatically.

<FileSource src="/framed/Theme/Theme" />

## Persist locally

Set `persist` to `true` to save the theme in [localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). Use `persistKey` for a custom storage key.

When persistence is enabled, theme changes sync across browser tabs that share the same `persistKey`.

<FileSource src="/framed/Theme/ThemePersist" />

## Follow the system

Set `system` to `true` to follow the operating system color scheme. The theme updates when the user changes the setting.

Set `systemThemes` to choose which theme represents light and dark; the default pairs `white` with `g100`.

With `persist` also set, the system preference wins when the page loads and the stored value is updated to match. Choosing a theme from a control keeps that theme until the system preference changes again. To keep the user's pick across loads, see [Follow the system until the user picks](#follow-the-system-until-the-user-picks).

To follow the system without JavaScript, see [Follow the system with CSS only](#follow-the-system-with-css-only).

<FileSource src="/framed/Theme/ThemeSystem" />

## Follow the system until the user picks

Set `system` to `"fallback"` to follow the system only until the user picks a theme. With `persist`, the pick is stored and wins over the system on the next load. A theme that comes from the system isn't stored, so a user who never picks keeps following the system.

When the stored theme is removed in another tab, the theme follows the system again.

<FileSource src="/framed/Theme/ThemeSystemFallback" />

## Apply before first paint

`Theme` restores a persisted or system theme after it mounts, so a server-rendered or prerendered page first paints the default theme. To avoid the flash, inline `themeScript` as the first script in `<head>`. It returns a small script that sets the theme on `<html>` before the page renders.

Pass `themeScript` the same `theme`, `tokens`, `persist`, `persistKey`, `system`, and `systemThemes` values as `Theme` so both pick the same theme and set the same tokens.

In SvelteKit, add a placeholder to `src/app.html` and replace it in a server hook.

```html
<!-- src/app.html -->
<head>
  %carbon.theme%
  %sveltekit.head%
</head>
```

```js
// src/hooks.server.js
import { themeScript } from "carbon-components-svelte";

const script = `<script>${themeScript({ persist: true, system: true })}</script>`;

export function handle({ event, resolve }) {
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace("%carbon.theme%", script),
  });
}
```

```svelte
<!-- src/routes/+layout.svelte -->
<Theme persist system />
```

For other setups, generate the string at build time and inline it the same way. With a Content Security Policy, add the page's nonce to the `<script>` tag.

## Follow the system with CSS only

`all.css` also has a `system` theme. Set `theme="system"` on `<html>`, and the page is White when the operating system is light and Gray 100 when it is dark. It runs no JavaScript, so nothing flashes. It suits static and server-rendered pages, and pages whose Content Security Policy blocks inline scripts.

```html
<html theme="system">
```

[ThemeZone](/components/ThemeZone#system-color-scheme) takes `theme="system"` too.

Use `Theme` with `system` and `themeScript` when you need more than White and Gray 100:

| You need | Use |
| :--- | :--- |
| White and Gray 100, with no JavaScript | `<html theme="system">` |
| Another pair, such as Gray 10 and Gray 90 | `<Theme system systemThemes={["g10", "g90"]} />` and `themeScript` |
| To remember the user's choice | `<Theme persist system="fallback" />` and `themeScript` |
| A theme control, or `update` events | `<Theme bind:theme system />` and `<ThemeToggle bind:theme />` |

The `theme` prop doesn't take `"system"`. It holds the theme that the controls show, `update` reports, and `persist` stores, so it is always one of the five themes. When `Theme` mounts, it sets the `theme` attribute on `<html>` to that theme.

So you can start with CSS and let `Theme` take over. Render `<html theme="system">` and mount `<Theme system />`. With the default `systemThemes`, `Theme` picks the theme that the page already shows, so nothing changes on screen.

## Custom theme

Override default Carbon theme tokens using the `tokens` prop.

`Theme` sets CSS custom properties as `--cds-{token}`. Not every token name maps directly to component styles. Components often use semantic tokens (like `layer-01`) rather than component-specific ones.

For example, primary buttons use `button-primary` for background, with separate `button-primary-hover` and `button-primary-active` tokens. Their text uses `text-on-color`, which other colored surfaces use too. On a light color, set `button-primary-text` for the text and icons on `button-primary` and `background-brand`, such as the primary button, a selected day and the selection bar. Set `button-secondary-text` for those of the secondary button. Check component CSS or Carbon docs to see which tokens affect a given component.

<FileSource src="/framed/Theme/ThemeTokens" />

### Token names

Tokens use Carbon v11 names, matching the v11 Figma kit: `layer-01`, `text-primary`, `border-subtle-01`, `body-compact-01`. v10 names such as `ui-01`, `text-01`, `interactive-01`, and `body-short-01` are not declared, so overriding one has no effect. Carbon's [v10 to v11 token table](https://github.com/carbon-design-system/carbon/blob/main/docs/migration/v11.md#design-tokens) lists each rename. The `tokens` prop is typed with `CarbonToken`, so editors complete token names and flag a v10 name as an error.

Components read contextual tokens such as `layer` and `field`, which hold the first layer's value. Overriding a first-layer token (`layer-01`, `field-01`, `border-subtle-00`) also sets its contextual token, unless you set that one too. A `Layer` still reads the numbered token for its own level.

Where a v10 token split into several v11 tokens, pick the one for the role. For example, `ui-03` became `border-subtle-01` for borders and `layer-accent-01` for fills.

### Sizes

Five tokens set the height of every button, field, menu row, table row, tab and toolbar. Text stays in the middle, and an icon-only button stays square.

| Token | Default | Read by, for example |
| :--- | :--- | :--- |
| `size-xsmall` | `1.5rem` | `size="xs"`, compact table rows |
| `size-small` | `2rem` | `size="sm"` and `size="small"`, short table rows |
| `size-medium` | `2.5rem` | Fields, `size="field"` buttons, medium table rows |
| `size-large` | `3rem` | Buttons, container tabs, table rows |
| `size-xlarge` | `4rem` | `size="lg"` buttons, modal footers, tall table rows |

```svelte
<Theme tokens={{ "size-medium": "2.25rem", "size-large": "2.5rem" }} />
```

A menu or table that [virtualizes](/components/DataTable#when-to-virtualize) its rows reads the token when it opens or mounts. Pass `virtualize={{ itemHeight }}` if the tokens change after that. Keep a target at least `1.5rem` tall. Fluid fields, menu bars, side navigation and trees keep their own heights.

### Corners

Six CSS custom properties round the corners. Set them on `:root`, or on an element to round what's inside it.

| Property | Default | Read by |
| :--- | :--- | :--- |
| `--ccs-radius-control` | `0` | Buttons, fields, single and multi-line code snippets |
| `--ccs-radius-container` | `0` | Tiles, cards, tables, pagination, notifications, modals |
| `--ccs-radius-overlay` | `0`, or `2px` for tooltips and popovers | Menus, calendars, tooltips, popovers |
| `--ccs-radius-small` | `2px` or `4px` | Content switcher, inline code, keys, search tokens, days of a calendar |
| `--ccs-radius-mark` | `2px` | Checkboxes |
| `--ccs-radius-tag` | Fully round | Tags |

```css
:root {
  --ccs-radius-control: 0.5rem;
  --ccs-radius-container: 0.75rem;
  --ccs-radius-overlay: 0.5rem;
}
```

Parts that touch share the corners of the whole: the buttons of a `ButtonSet`, the fields of an `InputGroup`, a time and its period, a table and its pagination. Tiles, tables and pagination also take one radius per corner, such as `0.875rem 0`. Fluid fields stay square, and so do modals that fill a small screen. A menu in a portal renders outside your element, so set the properties on `:root` to round it.

### Fields

By default a field has a fill and one line below it. Eight CSS custom properties change that for every field, from `TextInput` to `DatePicker`.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-field-edge` | `0px` | Width of the line around a field |
| `--ccs-field-line` | `1px` | Width of the line below, at least `1px` and at least as wide as the edge |
| `--ccs-field-edge-color` | `--cds-border-strong` | Color of both lines at rest |
| `--ccs-field-edge-disabled` | `transparent` | Color of both lines when disabled |
| `--ccs-field-pad` | `1rem` | Space beside the text of a field and its menu rows |
| `--ccs-field-radius` | `--ccs-radius-control` | Corners |
| `--ccs-field-shadow` | `none` | `box-shadow`, such as an inset one that makes the field look sunk |
| `--ccs-field-focus-fill` | `--cds-field` | Color of the field in focus |

```css
:root {
  --cds-field: var(--cds-background);
  --ccs-field-edge: 1px;
  --ccs-field-edge-disabled: var(--cds-border-disabled);
  --ccs-field-pad: 0.75rem;
}
```

Give each width a unit, also for zero: `0px`. A field keeps its height, and an open, read-only or invalid field keeps its own color. Fields that touch, such as those of an `InputGroup`, have one line between them. Fluid fields and fields in a toolbar, `Pagination`, `ConditionBuilder` or `ContainedList` keep the lines of their container. A shadow is no edge: keep `--ccs-field-edge-color` at 3:1 on the page.

### Buttons

A button has its label at the start and its icon in the far corner. These CSS custom properties change that for every `Button`, and for the buttons in other components.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-button-align` | `space-between` | Where the label and icon stand: a `justify-content` value |
| `--ccs-button-text` | `start` | How a label with more than one line is aligned |
| `--ccs-button-start`, `--ccs-button-end` | By size | Space beside the label, inside the `1px` border |
| `--ccs-button-gap` | `0px` | Space between the label and the icon |
| `--ccs-button-icon-position` | `absolute` | `static` puts the icon next to the label |
| `--ccs-button-icon-order` | `0` | `-1` puts the icon before the label |
| `--ccs-button-weight` | `400` | Weight of the label |
| `--ccs-button-block-align` | `baseline` | Where the label of an `lg` or `xl` button stands from top to bottom: an `align-items` value |
| `--ccs-button-block` | By size | Space above and below the label of an `lg` or `xl` button |
| `--ccs-button-radius` | `--ccs-radius-control` | Corners |
| `--ccs-button-corners` | `--ccs-button-radius` | Corners that differ, such as `0.875rem 0`. A button in a set, a footer or a toolbar has all of them too |
| `--ccs-button-set-gap` | `0px` | Space between the buttons of a `ButtonSet` |

For centered labels with the icon in front, set these together:

```css
:root {
  --ccs-button-align: center;
  --ccs-button-text: center;
  --ccs-button-start: 1rem;
  --ccs-button-end: 1rem;
  --ccs-button-gap: 0.5rem;
  --ccs-button-icon-position: static;
  --ccs-button-icon-order: -1;
}
```

Give each length a unit, also for zero: `0px`. The buttons of a set share its corners while they touch, and each has its own when there is a gap. A ghost button has the `spacing-05` token beside its label. A button with a `secondaryLabel` and a `MenuButton` keep the icon at the end. The buttons of a modal, side panel, tearsheet, card footer or toolbar fill it, so they stay square and touch until you give them [room](#bars).

### Bars

The buttons at the end of a modal, side panel, tearsheet, card or `ActionSet` fill the bar they are in, as do those of a table's toolbar. These CSS custom properties put room around them.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-footer-inset` | `0px` | Space around the buttons |
| `--ccs-footer-gap` | `0px` | Space between the buttons |
| `--ccs-footer-height` | By component | Height of the buttons of a modal, side panel, tearsheet and `InterstitialScreen` |
| `--ccs-footer-ghost` | By size | Width of a ghost button in an `ActionSet`, as a `flex` value. `0 0 auto` makes it as wide as its label, at the start of the row |
| `--ccs-toolbar-inset` | `0px` | Space around the buttons of a table's toolbar |

```css
:root {
  --ccs-radius-control: 0.375rem;
  --ccs-footer-inset: 1rem;
  --ccs-footer-gap: 0.5rem;
  --ccs-footer-height: 2.5rem;
  --ccs-footer-ghost: 0 0 auto;
  --ccs-toolbar-inset: 0.25rem;
}
```

Give each length a unit, also for zero. The buttons get the corners of other buttons once a footer has both an inset and a gap, or a toolbar has an inset. A toolbar keeps its height: its buttons get lower, down to the height of a label. The buttons of an `ActionSet` and a card take their height from their `size`.

### Surfaces

Six surfaces have a fill, an edge and a shadow, as in `--ccs-panel-fill`, `--ccs-panel-edge` and `--ccs-panel-shadow`.

| Surface | Properties start with | What reads it |
| :--- | :--- | :--- |
| Page | `--ccs-page` | `Content` |
| Bar | `--ccs-bar` | `Header` |
| Panel | `--ccs-panel` | Tiles, `Card`, and `DataTable` with its title and toolbar |
| Selected panel | `--ccs-selected` | A selected tile. Without them, the fill and shadow of a panel |
| Main button | `--ccs-button-primary` | `Button` |
| Second button | `--ccs-button-secondary` | `Button` with `kind="secondary"` |

A fill is a `background`, so it can be a gradient. An edge is a `border`. A shadow is a `box-shadow`, so it can be a glow, a bevel or several layers. Each looks as it does today until you set it.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-panel-lift` | `transparent` | Color over the fill of a tile or card on hover |
| `--ccs-button-lift` | `transparent` | Color over the fill of a main or second button on hover |
| `--ccs-button-primary-shadow-active` | The shadow at rest | Shadow of a pressed main button |
| `--ccs-button-secondary-shadow-active` | The shadow at rest | Shadow of a pressed second button |
| `--ccs-panel-color` | `--cds-layer` | One plain color for `Pagination` and for chart labels on a tile |
| `--ccs-selected-text` | The theme's colors | Text, errors, links, icons and the check mark on a selected tile or table row |
| `--ccs-choice-color` | `--cds-icon-primary`, or `--cds-support-success` for a toggle | Color of a checked checkbox, radio button and toggle |
| `--ccs-choice-mark` | `--cds-icon-inverse`, or `--cds-icon-on-color` for a toggle | The check mark or the handle on it |
| `--ccs-selected-color` | `--cds-layer-selected` | One plain color for a selected table row |
| `--ccs-highlight-edge` | None | Color of the edge of a `Scheduler` block. `createTheme` sets it when `--cds-highlight` is nearly the page's color |
| `--ccs-panel-gap` | `0` in a `TileGroup`, `1px` in a `TileGrid` | Space between tiles |
| `--ccs-corner-shape` | `round` | `corner-shape` of the corners that `--ccs-radius-*` rounds. Chrome and Edge only; other browsers keep round corners |

```css
:root {
  --ccs-page-fill: linear-gradient(var(--cds-background), var(--cds-layer-accent-01));
  --ccs-panel-fill: linear-gradient(var(--cds-layer-01), var(--cds-background));
  --ccs-panel-edge: 1px solid var(--cds-border-subtle);
  --ccs-panel-shadow: 0 0.25rem 0.75rem -0.25rem rgb(0 0 0 / 0.35);
  --ccs-panel-lift: rgb(69 137 255 / 0.12);
  --ccs-button-primary-fill: linear-gradient(#4589ff, #0043ce);
  --ccs-button-primary-shadow-active: inset 0 0.125rem 0.25rem #001141;
  --ccs-button-lift: rgb(255 255 255 / 0.15);
}
```

A fill replaces the hover color, so set a lift with it. For dark text on a light second button, set the `button-secondary-text` token. For a selected fill that the theme's text can't be read on, set `--ccs-selected-text`, and `--ccs-selected-color` to the darkest or lightest color of the fill. High contrast mode drops shadows, gradients and the edges you set, and draws Carbon's lines.

### Checkboxes, radio buttons and toggles

By default a checkbox and a radio button are an outline, and a toggle is a flat fill. These CSS custom properties give each a fill and a shadow. What is disabled or read-only stays flat.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-mark-edge` | `--cds-icon-primary` | Edge of a checkbox or radio button that is off |
| `--ccs-mark-fill` | `transparent` | Color inside that edge |
| `--ccs-mark-shadow` | `none` | Its `box-shadow` |
| `--ccs-choice-shadow` | `none` | `box-shadow` of a checked checkbox or radio button, in the color of `--ccs-choice-color` |
| `--ccs-choice-disabled` | `--cds-button-disabled` | Color of a checked checkbox that is disabled |
| `--ccs-radio-fill` | `transparent` | Color behind the dot of a checked radio button |
| `--ccs-radio-dot` | `--ccs-choice-color` | Color of that dot |
| `--ccs-toggle-fill` | `--cds-border-strong` | Color of a toggle that is off |
| `--ccs-toggle-shadow` | none | `box-shadow` of a toggle, on and off |
| `--ccs-toggle-knob` | `--ccs-choice-mark` | Color of the handle of a toggle that is on |
| `--ccs-toggle-knob-shadow` | `none` | `box-shadow` of the handle |

```css
:root {
  --ccs-mark-edge: #868b92;
  --ccs-mark-fill: #f2f4f6;
  --ccs-mark-shadow: inset 0 1px 2px rgb(20 28 40 / 0.2);
  --ccs-choice-color: #0f62fe;
  --ccs-choice-shadow: inset 0 1px 0 rgb(255 255 255 / 0.4);
}
```

### Header, tabs and tables

These CSS custom properties draw a `Header` and its `SubHeader`, line tabs, a `ContentSwitcher`, the rows of a `DataTable`, and the small parts in them. A header of its own color needs its own text. What opens from the header keeps the colors of the page.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-header-text` | `--cds-text-primary` | Name, icons and the open page in a `Header` |
| `--ccs-header-text-quiet` | `--cds-text-secondary` | The other pages in a `Header` |
| `--ccs-header-mark` | `--cds-border-interactive` | Line under the open page |
| `--ccs-header-line` | `--cds-border-subtle` | Line below a `Header`, and beside its pages |
| `--ccs-header-hover` | `--cds-background-hover` | Background of a link or action on hover |
| `--ccs-header-focus` | `--cds-focus` | Focus ring in a `Header` |
| `--ccs-header-height` | `3rem` | Height of a `Header`. The side nav, the content and the header's panels start below it |
| `--ccs-tab-rail` | `2px` | Height of the line under each tab |
| `--ccs-tab-line` | `2px` | Height of the line under the open tab |
| `--ccs-tab-fill` | `none` | Background of the open tab |
| `--ccs-tab-radius` | `0` | Corners of the open tab |
| `--ccs-switcher-line` | `--cds-border-inverse` | Line around a `ContentSwitcher`, and between its switches, which have `--cds-border-subtle` without it |
| `--ccs-switcher-selected` | `--cds-layer-selected-inverse` | Color of the selected switch |
| `--ccs-switcher-text` | `--cds-text-inverse` | Text of the selected switch |
| `--ccs-switcher-shadow` | `none` | `box-shadow` of the selected switch |
| `--ccs-switcher-tray` | `transparent` | Color behind all the switches |
| `--ccs-switcher-tray-shadow` | `none` | `box-shadow` of that tray |
| `--ccs-switcher-pad` | `0px` | Space around the switches in the tray. The switcher keeps its height |
| `--ccs-switcher-align` | `normal` | `justify-content` of a switch, such as `center` |
| `--ccs-switcher-weight` | `400` | `font-weight` of the selected switch |
| `--ccs-table-head` | `--cds-layer-accent` | Color of the header and footer of a table |
| `--ccs-table-sorted` | `--cds-layer-selected-hover` | Color of the header of a sorted column |
| `--ccs-table-row` | `--cds-layer` | Color of a table's rows |
| `--ccs-table-line` | `--cds-border-subtle` | Color of the line between rows |
| `--ccs-table-pad` | `1rem` | Space beside the text of a cell |
| `--ccs-table-edge` | `--ccs-panel-edge` | `border` of a table and its `Pagination` |
| `--ccs-mark-size` | `1.125rem` | Size of a radio button's circle. A checkbox is `0.125rem` smaller. Both take a press in as much room as before |
| `--ccs-tag-edge` | `none` | `box-shadow` of a `Tag`, such as `inset 0 0 0 1px currentcolor` for a line in the color of its text |

```css
:root {
  --ccs-bar-fill: #161616;
  --ccs-header-text: #f4f4f4;
  --ccs-header-text-quiet: #c6c6c6;
  --ccs-header-line: #393939;
  --ccs-header-hover: #393939;
  --ccs-tab-rail: 0px;
  --ccs-tab-line: 0px;
  --ccs-tab-fill: var(--cds-layer-selected);
  --ccs-tab-radius: 1.25rem;
  --ccs-table-row: transparent;
  --ccs-panel-color: var(--cds-layer-01);
}
```

Give each length a unit, also for zero. The `--ccs-tab-*` properties set line tabs, not `type="container"` or vertical ones. With transparent rows, set `--ccs-panel-color`: columns that stay in view need a color of their own. A header that sticks needs one too, in `--ccs-table-head`. High contrast mode keeps the lines of the tabs, and the lines and space of a table.

### Overlays

Three CSS custom properties draw what opens above the page. Its corners come from `--ccs-radius-overlay`.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-shadow-overlay` | By component | `box-shadow` of menus, calendars, popovers, tooltips and toasts. It can have several layers, such as an edge and a shadow |
| `--ccs-overlay-fill` | `--cds-layer` or `--cds-field` | `background` of menus, calendars and popovers. It can be a gradient |
| `--ccs-overlay-gap` | `0px` | Space between a field or button and its menu |

```css
:root {
  --ccs-shadow-overlay:
    0 0 0 1px var(--cds-border-subtle), 0 0.75rem 1.5rem -0.5rem rgb(0 0 0 / 0.35);
  --ccs-overlay-fill: linear-gradient(var(--cds-layer-01), var(--cds-background));
  --ccs-overlay-gap: 0.25rem;
}
```

Give the gap a unit, also for zero. With `--ccs-shadow-overlay`, the caret of a popover has no shadow. High contrast mode drops the shadow and the gradient, and draws a line around each menu.

### Chart bars

Four CSS custom properties draw the bars of the charts in `carbon-components-svelte/viz`.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-chart-bar-radius` | `0` | Corners of a bar, and of the track behind it. A bar of `BarChart`, `ComboChart` or `Histogram` has them at its end only, and is square on the axis |
| `--ccs-chart-bar-edge` | `0` | `border` of a bar |
| `--ccs-chart-bar-shadow` | `none` | `box-shadow` of a bar |
| `--ccs-chart-bar-sheen` | `none` | `background-image` over the color of a bar |

```css
:root {
  --ccs-chart-bar-radius: 0.1875rem;
  --ccs-chart-bar-edge: 1px solid color-mix(in srgb, currentcolor 45%, #ffffff);
  --ccs-chart-bar-shadow: 0 0 0.625rem color-mix(in srgb, currentcolor 45%, transparent);
  --ccs-chart-bar-sheen: linear-gradient(rgb(255 255 255 / 0.5), rgb(255 255 255 / 0));
}
```

`currentcolor` is the color of each bar, so one value fits every series. `RankBars`, `StackedBar`, `SpanWaterfall`, `FunnelBars`, `FunnelCompare`, `ComparisonBar`, `ShareOfTotal` and `TargetIndicator` read them. `BarChart`, `ComboChart`, `Histogram`, `ParetoChart` and `WaterfallChart` draw SVG, which takes the radius only. A failed span keeps its hatch in place of the sheen. High contrast mode drops the shadow and the sheen.

### Notifications

An `InlineNotification` and a `ToastNotification` have a thick edge at the start. With `lowContrast`, they also have a thin line around them, and can have a disc behind the icon.

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-notification-edge` | `3px` | Width of the thick edge |
| `--ccs-notification-line` | `0.4` | Strength of the thin line of an `InlineNotification`, from `0` to `1` |
| `--ccs-notification-disc` | `transparent` | Color of the disc |
| `--ccs-notification-disc-size` | `0px` | Size of the disc. The icon is `20px` |
| `--ccs-notification-disc-shadow` | `none` | `box-shadow` of the disc |
| `--ccs-radius-notification` | `--ccs-radius-container` | Corners |

### Progress bars and sliders

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-groove-fill` | The theme's track color | Track of a `ProgressBar`, `Slider` and range slider |
| `--ccs-groove-shadow` | `none` | `box-shadow` of the track |
| `--ccs-radius-groove` | `0` | Corners of the track and its bar |
| `--ccs-progress-shadow` | `none` | `box-shadow` of the bar of a `ProgressBar` |
| `--ccs-slider-size` | `2px` | Height of the track of a slider. At `6px` the mark at its start is gone |
| `--ccs-slider-handle-size` | `14px` | Size of the handle |
| `--ccs-slider-handle-grow` | `1.4286` | How much the handle grows on hover and in focus |
| `--ccs-slider-handle-fill` | `--cds-layer-selected-inverse` | `background` of the handle |
| `--ccs-slider-handle-shadow` | none | `box-shadow` of the handle |
| `--ccs-slider-handle-ring` | Two inset lines | Focus ring of the handle, above its shadow |

```css
:root {
  --ccs-groove-shadow: inset 0 1px 2px rgb(20 28 40 / 0.25);
  --ccs-radius-groove: 4px;
  --ccs-slider-size: 6px;
  --ccs-slider-handle-size: 20px;
  --ccs-slider-handle-grow: 1;
  --ccs-slider-handle-fill: #ffffff;
  --ccs-slider-handle-shadow: 0 0 0 1px #868b92, 0 1px 3px rgb(20 28 40 / 0.5);
  --ccs-slider-handle-ring: 0 0 0 2px var(--cds-background),
    0 0 0 4px var(--cds-focus);
}
```

Give each length a unit, also for zero. High contrast mode draws both as Carbon does.

### Motion, focus and headings

| Property | Default | What it sets |
| :--- | :--- | :--- |
| `--ccs-duration-fast-01` | `70ms` | Color changes on hover and press |
| `--ccs-duration-fast-02` | `110ms` | Small moves, such as a chevron that turns |
| `--ccs-duration-moderate-01` | `150ms` | Tiles and panels that open |
| `--ccs-duration-moderate-02` | `240ms` | Modals, dialogs and side panels |
| `--ccs-duration-slow-02` | `700ms` | The overlay behind `Loading` |
| `--ccs-ease-standard` | `cubic-bezier(0.2, 0, 0.38, 0.9)` | Curve of what changes in place |
| `--ccs-ease-enter` | `cubic-bezier(0, 0, 0.38, 0.9)` | Curve of what comes in |
| `--ccs-ease-exit` | `cubic-bezier(0.2, 0, 1, 0.9)` | Curve of what leaves |
| `--ccs-focus-width` | `2px` | Width of the focus outline, `2px` or more |
| `--ccs-focus-offset` | `-2px` | Space between that outline and a field, tile or clickable card |
| `--ccs-font-heading` | The font of the page | Font of headings, titles and large numbers |

Each curve has an expressive one, such as `--ccs-ease-enter-expressive`. People who ask for less motion get none, whatever these are set to. A component's `transition` prop has a `duration` of its own.

```css
:root {
  --ccs-duration-fast-01: 0ms;
  --ccs-duration-fast-02: 80ms;
  --ccs-focus-width: 3px;
  --ccs-focus-offset: 2px;
  --ccs-font-heading: Georgia, serif;
}
```

Give each value a unit, also for zero. A `Button` draws its ring inside its edge, so these don't change it.

## Brand theme

Build a brand theme from one color with `createTheme`. Pass a base theme and a brand color, and a word each for its [shape](#shape). It returns `tokens` for `Theme`, `warnings`, and a `css` method for static use. Try it in the [theme builder](/theme-builder).

```svelte
<script>
  import { createTheme, Theme } from "carbon-components-svelte";

  const { tokens } = createTheme({ theme: "g100", brand: "#d02670" });
</script>

<Theme theme="g100" {tokens} />
```

The brand becomes `button-primary`. The tokens Carbon pairs with its brand blue follow it: the button hover and active states, interactive borders, focus, links, and `background-brand`. Dark themes get lighter link and interactive colors, as in Carbon.

A Carbon palette color, such as purple 60 (`#8a3ffc`), steps through Carbon's own palette. Any other color keeps its hue and takes the luminance of Carbon's steps, so it keeps Carbon's contrast. `support-info` and `link-visited` keep their Carbon values, since Carbon doesn't tie them to the brand.

### Light brands and tinted grays

A light brand works as the fill of a button, whose text turns dark, but not as the color of a link on a white page. Set `mark` for what stands on the page: links, interactive borders and icons, tertiary buttons, and focus. Where darker hover and active colors are too dark for the dark text, they are lighter than the brand instead.

Set `neutral` to tint the grays. Each gray of the base theme takes the hue of `neutral` and keeps its luminance, so the theme keeps its contrast. White, black and the support colors don't change.

```js
createTheme({ brand: "#ffc400", mark: "#161616", neutral: "#84806f" });
```

### Shape

One word sets the CSS custom properties that go together. Round corners, for example, take a line around each field, room in the footer of a modal, and a gap between a field and its menu.

```js
createTheme({
  theme: "g10",
  brand: "#0b6f7d",
  neutral: "#6b8a94",
  corners: "round",
  depth: "raised",
  buttons: "centered",
  font: { sans: "Atkinson Hyperlegible Next" },
});
```

| Option | Values, the first is the default |
| :--- | :--- |
| `corners` | `"square"`, `"soft"` (4px), `"round"` (8px, containers 12px), `"pill"` (20px), `"squircle"` (12px, containers 16px), `"cut"`, or a radius each for `control`, `button`, `container`, `overlay`, `small`, `mark`, `tag`, `notification`, `switcher` and `groove`, and a `shape` |
| `size` | `"usual"`, `"compact"` (24px to 56px, 12px at the sides), `"roomy"` (32px to 72px, 20px at the sides), or `{ sizes, pad, header, mark }` in pixels |
| `fields` | `"filled"`, `"outlined"`, `"underlined"`, or `{ kind, shadow, focus }` with one of these as the `kind` |
| `buttons` | `"spread"`, `"centered"`, `"icon-first"`. The last two also center the label of a tall button from top to bottom |
| `depth` | `"filled"`, `"flat"` (menus have a line and no shadow), `"lines"`, `"raised"` |
| `table` | `"lines"`, `"open"` (no lines between rows, no edge around), or `{ edge, line, pad }` |
| `chart` | `"flat"`, or `{ radius, edge, shadow, sheen }` for [bars](#chart-bars) |
| `tabs` | `"line"`, `"fill"` |
| `switcher` | `"inverse"`, `"brand"`, or `{ selected, text, line, shadow, tray, trayShadow }`. A `tray` leaves room around each switch and centers the labels |
| `choices` | `"neutral"`, `"brand"`: a checked checkbox, radio button and toggle. Or `color`, `mark` and `shadow` when on, `disabled` for a checked checkbox, `offEdge`, `offFill` and `offShadow` when off, `radioFill`, `radioDot`, `toggleFill`, `toggleShadow`, `toggleKnob` and `toggleKnobShadow` |
| `notifications` | `"bar"`, or `{ edge, line, disc, discShadow }` for [notifications](#notifications) |
| `progress` | `"flat"`, or `{ fill, shadow, barShadow, track, handle }` for [progress bars and sliders](#progress-bars-and-sliders). The `handle` has a `size`, a `fill` and a `shadow` |
| `tags` | `"filled"`, `"outlined"`, or an `edge` and `{ fill, text }` for each color, such as `red` |
| `header` | `"page"`, `"brand"`, `"dark"` |
| `motion` | `"quick"`, `"soft"`, `"none"` |
| `font` | `{ sans, heading, mono, weight }`. `weight` is for the label of a button: 300, 400 or 600 with the IBM Plex of the theme stylesheets, as another value shows the nearest of these. `sans` is for dates and times too |

A control radius over 4px turns `filled` fields into `outlined`, since a line below can't follow the corner. `"cut"` takes the corners off in Chrome and Edge, and rounds them in other browsers. `"squircle"` starts the curve softly in the same two. Others draw a radius 4px smaller, since a round corner looks rounder. `choices: "brand"` is the color of `mark`, with white or dark on it. Set `mark` with a light brand, such as yellow, or the ring of a radio button is hard to see. Another `sans` font sets letter spacing to `0`, since Carbon's is for IBM Plex. [Load the fonts](/fonts) yourself.

`tokens` wins over every word. Beside Carbon's token names it takes the `--ccs-*` properties above with their whole name, and so do `Theme` and `themeScript`:

```js
createTheme({
  brand: "#0b6f7d",
  corners: "round",
  tokens: { "--ccs-radius-container": "1rem" },
});
```

### Materials

A word isn't enough for brushed metal or a night sky. `surfaces` sets the [surfaces](#surfaces) as they are: a `background`, or a `fill`, an `edge` and a `shadow`. A color alone as the `edge` is a line of `1px`. The keys are `page`, `bar`, `panel`, `selected`, `button-primary` and `button-secondary`. `selected` and `button-secondary` also take `text`, the color of what is written on them.

```js
createTheme({
  theme: "g100",
  brand: "#e6f53c",
  mark: "#4ff0ff",
  neutral: "#5d8a96",
  corners: { container: "0 14px 0 0", control: "0 14px", shape: "bevel" },
  gap: 8,
  surfaces: {
    page: "radial-gradient(120% 90% at 62% 0%, #0b1c24, #05090c 62%)",
    panel: { fill: "linear-gradient(#0b181e, #070f13)", edge: "#1f424d" },
    selected: { fill: "#12170c", edge: "#e6f53c", shadow: "0 0 18px #e6f53c33" },
  },
  tokens: { "layer-01": "#0a1419", "field-01": "#0a1419" },
});
```

`gap` is the space between the tiles of a group or grid, in pixels: `8` with round corners, else none. `--ccs-panel-color` and `--ccs-selected-color` are the last color of their gradient until you set them. Menus, dialogs and fields keep their plain colors, so set `layer-01` and `field-01` to match.

### Base themes

The tokens suit their base theme only. If users can switch themes, call `createTheme` for each theme and pass the matching tokens with it.

### Contrast warnings

`warnings` lists each pair below WCAG AA. Each warning has both token names, the ratio, the minimum, and a message.

| Foreground | Background | Minimum |
| :--- | :--- | :--- |
| `button-primary-text`, or `text-on-color` without it | `button-primary`, `button-primary-hover` | 4.5:1 |
| `link-primary`, `text-secondary`, `text-helper`, `text-placeholder`, `text-error` | `background`, `layer`, `field` | 4.5:1 |
| `border-strong`, `interactive`, `focus`, and `--ccs-field-edge-color` when set | `background`, `layer`, `field` | 3:1 |
| `--ccs-mark-edge` | `background`, `layer` | 3:1 |
| `field`, when `--ccs-field-edge-color` is `transparent` | `background` | 3:1 |
| The text above, and `text-primary` | The fill of a page, panel or selected panel in `surfaces` | 4.5:1 |
| `selected.text` in place of them | The fill of `selected`, or `layer-selected` without one | 4.5:1 |
| The text of a header or button | Its fill in `surfaces`, or the `header` color | 4.5:1 |

A gradient counts with the color that is hardest to read on. A size below `24px` gives a warning with `size` and `height` in place of the two tokens.

Fix the links and borders of a light brand with `mark`, and any other pair with an override in `tokens`. Overrides win over the derived tokens.

```js
const { warnings } = createTheme({
  brand: "#f1c21b",
  mark: "#8e6a00",
});

warnings; // []
```

### Static CSS

Call `css` to get the tokens as a CSS rule for a stylesheet. The rule applies while the base theme is set on the html element, so load it after `all.css`. Pass a selector to scope it elsewhere. Charts from `carbon-components-svelte/viz` inside that scope take its colors too.

```js
const { css } = createTheme({ theme: "g100", brand: "#d02670" });

css(); // :root[theme="g100"] { --cds-button-primary: #d02670; ... }
css(".brand-zone");
```

## Printing

The stylesheets leave out what only works on a screen and print the rest.

| On paper | What |
| :--- | :--- |
| Left out | The UI Shell, the toolbar and pagination of a table, the buttons of a CodeSnippet, tooltips, menus, the notification queue and skeletons |
| In full | Closed Accordion and Disclosure items, a closed ExpandableTile, a closed CodeSnippet, whose long lines wrap, a table with a sticky header, and code in [Prose](/components/Prose), which also prints the address of each external link |
| In one piece | Table rows, tiles and notifications don't break across pages |
| In color | Marks that are only a background: ticks, switches, sliders, bars, status dots and legends, and the ground under light text, such as a high contrast tag. Browsers leave out other backgrounds unless the reader turns them on |
| In White's colors | A page or `ThemeZone` in Gray 80, 90 or 100, since paper is white and browsers leave out backgrounds. Colors in the `tokens` of a dark `Theme` are left out too; its sizes, corners and fonts stay |

An open modal or side panel prints. A closed item with `lazy` has no content yet, so it stays empty. To print every row and column of a table, see [Print](/components/DataTable#print).

Change a rule in your own `@media print` block, loaded after the stylesheet:

```css
@media print {
  .bx--table-toolbar {
    display: flex;
  }
}
```

To print the background of your own mark, set `print-color-adjust` on it. Leave out an element that has text and no background: children inherit the value, and a browser then no longer darkens pale text.

```css
@media print {
  .route-color {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
```

Colors that your own CSS gives a dark theme, or that come from [`css`](#static-css), also apply on paper, next to White's. Keep them on the screen:

```css
@media screen {
  :root[theme="g100"] {
    --cds-background: #0b1f2a;
  }
}
```

## Token data

Import token names and values from `carbon-components-svelte/tokens` to list tokens, build a palette, or pass a theme color to code that can't read CSS custom properties, such as a canvas. The data comes from the same build as `all.css`, so it has the same Carbon v11 names and values.

| Export | Contents |
| :--- | :--- |
| `colorTokens` | Theme colors, with a value for each theme |
| `componentTokens` | Button, tag, notification, content switcher, and status colors, with a value for each theme |
| `typeTokens` | Type styles: font size, weight, line height, and letter spacing |
| `spacingTokens`, `layoutTokens`, `containerTokens`, `sizeTokens` | Spacing and size scales |

Each token name is also a custom property, `--cds-{name}`. Contextual tokens such as `layer` and `field` hold their value on the first layer; inside a `Layer`, read the numbered token for that level.

```js
import { colorTokens, typeTokens } from "carbon-components-svelte/tokens";

colorTokens["background"].g100; // "#161616"
typeTokens["heading-compact-01"]["font-size"]; // "0.875rem"
```

The table below lists every theme color. The [token reference](/tokens) shows every token with a swatch in all five themes, plus the type, spacing and size scales.

<FileSource src="/framed/Theme/ThemeTokenData" />

## Controls

Bind `ThemeToggle`, `ThemeSelect`, `ThemeDropdown`, or `ThemeContentSwitcher` to `theme` to let people pick it. Each is a separate component, so a page loads only the control it shows.

### Toggle

`ThemeToggle` switches between two themes, "white" and "g100" by default. Set `themes` to pick the pair; other props go to the `Toggle`.

<FileSource src="/framed/Theme/ThemeToggle" />

#### Custom

<FileSource src="/framed/Theme/ThemeToggleCustom" />

### Select

`ThemeSelect` lists every theme. Set `themes` to choose which ones and their order; other props go to the `Select`.

<FileSource src="/framed/Theme/ThemeSelect" />

#### Custom

<FileSource src="/framed/Theme/ThemeSelectCustom" />

### Dropdown

`ThemeDropdown` lists every theme in a `Dropdown`. Set `themes` to choose which ones; other props go to the `Dropdown`.

<FileSource src="/framed/Theme/ThemeDropdown" />

#### Custom

<FileSource src="/framed/Theme/ThemeDropdownCustom" />

### Content switcher

`ThemeContentSwitcher` shows every theme side by side in a `ContentSwitcher`, so each is one click away. Set `themes` to choose which ones and their order; other props go to the `ContentSwitcher`.

<FileSource src="/framed/Theme/ThemeContentSwitcher" />

#### Custom

<FileSource src="/framed/Theme/ThemeContentSwitcherCustom" />

## Events

Theme dispatches an `update` event whenever `theme` changes, whether from a theme control or a bound value updated elsewhere in your app. The initial theme on mount does not dispatch `update`.

```svelte
<Theme bind:theme on:update={(e) => console.log(e.detail.theme)} />
<ThemeToggle bind:theme />
```

## Slot

Use the default slot to access the current `theme` value with `let:theme`, without duplicating local state.

```svelte
<Theme let:theme>
  <p>Current theme: {theme}</p>
</Theme>
```

## Exported themes constant

The `themes` constant exports all theme keys and labels for programmatic use.

Import `themes` from the Theme component file in a `script context="module"` block.

```html
<script context="module">
  import { themes } from "carbon-components-svelte/src/Theme/Theme.svelte";

  // themes = {
  //   white: "White",
  //   g10: "Gray 10",
  //   g80: "Gray 80",
  //   g90: "Gray 90",
  //   g100: "Gray 100"
  // }

  // Get all theme keys programmatically
  const themeKeys = Object.keys(themes); // ["white", "g10", "g80", "g90", "g100"]

  // Build custom theme selectors with correct labels
  Object.entries(themes).forEach(([key, label]) => {
    console.log(`${key}: ${label}`); // "white: White", etc.
  });
</script>
```
