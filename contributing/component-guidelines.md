# Component guidelines

Rules for components that compose several Carbon elements, such as grids, trees, editors, boards, pickers and overlays. [CONTRIBUTING.md](../CONTRIBUTING.md) and the guides in [`contributing/`]() apply to all code in this repository and take precedence over this file.

- [Principles](#principles)
- [Styles](#styles)
- [API](#api)
- [Keyboard and accessibility](#keyboard-and-accessibility)
- [Motion](#motion)
- [UI text](#ui-text)
- [Icons and pictograms](#icons-and-pictograms)
- [Data visualization](#data-visualization)
- [Forms, filters and messages](#forms-filters-and-messages)
- [App frame](#app-frame)
- [Async states](#async-states)
- [Chat](#chat)
- [Timing](#timing)
- [Svelte](#svelte)
- [Design checks](#design-checks)
- [Performance checks](#performance-checks)
- [Pull requests](#pull-requests)

## Principles

- Match Carbon's design. Where this library can improve behavior, developer experience or speed, improve it.
- Carbon React's behavior is evidence, not the rule. Where it contradicts the WAI-ARIA APG or these guidelines, follow them and say so in the pull request (for example, disabled menu items stay focusable).
- If a rule, test or budget blocks a better design, change the rule in the same pull request and give the reason.
- Add no runtime dependencies. Ship optional code from a separate entry point, as `carbon-components-svelte/syntax` does.
- Support performance claims with measurements, for example "1.5 ms per arrow key at 10,000 rows; 6 ms at 4x CPU throttling".
- Build the smallest version that tests the design. List what is deferred and why.
- A component fits and contains itself in an ordinary layout. A consumer never needs a `:global(.bx--…)` override, a wrapper or a reset to make it fit; an example that needs one shows a bug or a missing prop.

## Styles

### Reuse Carbon classes

Before you write CSS, look for a Carbon block whose rules you can use unchanged. Use a class only if you want all of its rules.

- Grids and tree tables: use DataTable's classes and its `headers` shape. Write row headers as `<td role="rowheader">` so DataTable's `td` rules for padding, zebra, hover and selected state apply. A `<th scope="row">` needs all four restyled.
- Lists in a panel: use the ListBox classes. The menu classes are for a popup (absolute position, shadow, hidden until open). Override the position in the component's partial.
- Anchored panels: use Popover or Toggletip. Their caret centers on targets of any size.
- Drawers and full-height overlays: use the dialog lifecycle, scroll lock and focus trap from SidePanel and the modals. Use ActionSet for the buttons.
- Page and table toolbars: use DataTable's Toolbar layout (`bx--table-toolbar`). Items fill the toolbar's height with no inner padding, and a search field's bottom border is the toolbar's bottom edge. A toolbar inside a field, such as a text editor's, keeps field-sized buttons and leaves the field's focus ring visible.
- Content surfaces: use `Layer` and `Tile`. For content, use `Tag`, `UserAvatar` and `OverflowMenu`.
- If a component includes parts you do not need (Slider renders a label row and a number input), import its helpers and custom properties instead of the component.
- Fix a bug in a reused class at its shared rule, not in a copy scoped to your component. A scoped copy leaves every other user of the class broken. SelectionBar patched batch actions' icon fill and RTL gap under `.bx--selection-bar`; [#5888](https://github.com/carbon-design-system/carbon-components-svelte/pull/5888) fixed the shared rules, and the copies became dead code.

### Tokens

[Custom styles](styles.md#conventions) has the token rules for every partial. Components that compose several elements also follow these:

- `*-selected`, `*-hover` and `*-active` tokens mark states. Do not use them as surface colors.
- Show a status (error, warning, success, info) with one color everywhere it appears in a component. Pair the color with a cue that does not depend on color: text or a shape. Do not add a second badge or icon for the same status.
- Red asks someone to act. Work that was skipped, a count, or a connection that retries by itself is gray.
- Do not show "away", "skipped" or "not needed" with `opacity`: text at 50% fails contrast. Use another fill, or `$text-secondary`.
- Do not cross text out. Show what was removed in gray, or on a light red with a minus sign, so it can still be read.
- Categorical colors, such as event or tag categories, use a fill and one accent (a bar or a dot) in the same hue. Add a border only under `forced-colors: active`, where fills disappear.
- Search matches use `$highlight`. The current match adds a 2 px `$focus` outline. Do not reuse a style the content can produce itself, such as inverse text.
- Custom properties that this library adds use the `--ccs-*` prefix. Use a theme token if one exists. If none fits (there is no text-safe yellow or orange), use Carbon palette values, one set for light themes and one for dark.

### Spacing

- Use the spacing scale for all gaps, padding and sizes: 2, 4, 8, 12, 16, 24, 32, 40, 48 px and up.
- The gap between groups is at least twice the gap between items in a group, measured between visible content (text and icon ink), not between element boxes. Do not use one gap for every item in a row.
- Columns of monospace content in code and logs (line numbers, timestamps, levels, ids) have fixed widths in `ch`, so values line up across rows. A `ch` width does not include letter spacing, and Carbon's `code-01` and `code-02` styles add 0.32 px per character. Set `letter-spacing: 0` on those columns.
- Use the row heights of the most similar component's [size family](code-style.md#carbon-v11-size-aliases): DataTable sizes for grids, ListBox sizes for fields. Accept the family's aliases.
- Repeated rows of one shape have one pitch, and it is a multiple of 4 px. Rows with optional or wrapping content share one minimum height and one padding instead. Rows that overlap by 1 px to share a border move 1 px off the grid per row.
- A grid uses at most two line styles, for example hour lines and day lines, both `$border-subtle`. Show extra guide lines only during an interaction such as a drag.
- Rows of form fields use fixed widths for every column except the last, so fields line up across rows. Only the last column grows.
- Columns in a board or a grid keep their width when content changes. Set a fixed or minimum and maximum width; long content wraps or truncates inside the column. A column that shows numbers, dates or ids is at least as wide as its widest value; it grows past a consumer's width before it cuts a value.
- Parts that move inside a component, such as slider thumbs and drag handles, stay inside the component's box at every value.
- Content outside a fixed range, such as a bar past the end of a time axis, is clipped at the range edge and marked as continuing.
- Decorative layers (highlights, overlays, rings drawn with pseudo-elements) set `pointer-events: none` so they never take a click.
- Room reserved for a control (copy, close, clear, toggle) goes when the control is hidden or moves elsewhere. Left in place, it stops text short of the edge, and in a code area, whose padding is physical, it turns into a visible indent under `dir="rtl"`. Detect the control with `:has()` or a modifier class the component already sets ([#5887](https://github.com/carbon-design-system/carbon-components-svelte/pull/5887), [#5894](https://github.com/carbon-design-system/carbon-components-svelte/pull/5894)).
- Content at the end of a row keeps the row's end padding: a cut name, a count, a badge, an action. Put the padding on the row or on its last item, so it stays when nothing follows the name ([#6301](https://github.com/carbon-design-system/carbon-components-svelte/issues/6301)). A ghost button that fills the end is the exception; its icon keeps the padding. The [layout sweep](testing.md#layout-sweep) checks this.
- A component with a maximum width is also limited by its container: `max-inline-size: min(13rem, 100%)` ([#6302](https://github.com/carbon-design-system/carbon-components-svelte/issues/6302)).
- Show nesting with an indent and a 2 px inline-start rule (`$border-subtle`). Do not put a bordered box inside another bordered box. Nested levels then share the outer level's inline-end edge.
- Page-level surfaces use `$background`, with fields on `$field`. Panels and narrow overlays use `$layer`.

### Bars, panels and menus

- One line separates two parts. The last row of a list draws no border when what follows brings its own.
- Tools in one bar run from edge to edge: fields, buttons and menus without gaps, 40 px high in a dense tool and 48 px on a page, with one text size on one baseline.
- A panel beside or under a bar starts at that bar's line, and columns keep their edges from the bar to the end of the page. Bars in neighboring panes have one height.
- An open trigger and what it opened are one surface: the same color, with no line or shadow between them.
- A menu or list under a field is as wide as the field, and its text starts where the field's text starts. It is wider only when a text would be cut. The field keeps its focus ring while the list is open.
- The current choice in a menu has a checkmark, and every row has a hover and a focus state.
- A panel is as tall as its content, up to a maximum. It has no minimum height.
- When many rows choose from the same few values, make each value a column with one mark per row, not a menu in each row. A closed group keeps its columns and shows counts in them.
- Rows for scanning are 24 px high, with 24 px targets, on a touch screen too.

### Alignment

Align what the eye sees: the ink of glyphs and icons, and text baselines. Element boxes include padding that the eye does not see.

- Content in a toolbar or header starts at the same inline edge as the rows below it. The first icon's visible edge and the first character of the first column share one x.
- Centered content aligns on a shared center axis. A centered column header and the centered value below it, such as a weekday and its date in a circle, share one center.
- Icons side by side have the same optical size. Draw them on the same artboard (16 px) with a similar ink extent. A letterform icon such as "Aa" that fills less of its box reads smaller than an arrow beside it.
- Text in adjacent controls of one row shares a baseline. In a flex row with mixed type sizes, use `align-items: baseline`. Align on the baseline only when every item starts with text. An item that starts with an icon takes its baseline from the icon; align those rows to the top.
- Text the user writes (log lines, messages, editor paragraphs, search queries) reads in its own direction on a page of the other direction. Blocks of text get `dir="auto"`. Text inputs get `unicode-bidi: plaintext`, which keeps the field's padding and icons on the page's sides. Text cut on one line needs it too: without `dir="auto"`, a Latin name on a right-to-left page loses its start ([#6305](https://github.com/carbon-design-system/carbon-components-svelte/issues/6305)). Keep an icon outside the element that has `dir`, or it lands on the wrong side.
- Center an icon on the cap height of the text beside it. A 16 px icon next to `body-compact-01` text centers in the 18 px line, which lands within 0.4 px of the cap height. Inline in running text, `vertical-align: middle` centers on the x-height instead, about 0.09 em low in IBM Plex Sans. Lift the icon with a negative `top` on a positioned element, which keeps the line box. Check `toHold("aligned")` with `edge: "cap-center"`, and check icons whose weight sits to one side, such as Copy, on a 2x screenshot. When the text wraps, the icon stays on the first line: `align-items: flex-start`, with the icon centered in the height of one line. A button, a tile or a row that is one target centers it on the block instead. See `e2e/icon-first-line.test.ts` ([#6306](https://github.com/carbon-design-system/carbon-components-svelte/issues/6306)).
- Fields in a row align to the top of their field box. A message under one field does not move its neighbors. To center a shorter control, such as a toggle, center that control; do not center the field wrappers.
- Align numbers by place value: right-align numeric columns and use `tabular-nums`.
- Check alignment on a 2x screenshot. Edges that should line up differ by at most 0.5 CSS px.

### Type

- Use the productive type styles in components: `body-compact-01` for UI text, `label-01` for labels and helper text, `heading-compact-01` and `-02` in panels, `code-01` and `-02` for code. Use expressive styles only on marketing-style surfaces.
- Text is at least 12 px (`label-01`), including tags, counts, timestamps and stand-in content such as Flag's code box. Where 12 px text can't fit, show no text and keep it in the accessible name and a `title`. The code box set 7 to 11 px text at 16 to 24 px wide until [#5380](https://github.com/carbon-design-system/carbon-components-svelte/pull/5380).
- Wrap a formatted number in `<bdi>` with the direction of the locale that formatted it.
- Use the monospace family for code, terminals and logs only. Names, ids, paths and versions in a table, a label or a filter are IBM Plex Sans, with `tabular-nums` where digits line up. Keep the type Carbon sets on a component, such as `code-02` in date inputs.
- Each text slot either wraps or truncates, and the component documents which. Labels, menu items and error messages wrap. Single-line cells and tags may truncate. Error messages never truncate.
- Use `text-wrap: balance` on headings and `text-wrap: pretty` on body text.
- Body text in long descriptions is at most about 70 characters per line, about 480 px of `body-compact-01`. A `70ch` width holds about 88 characters of IBM Plex Sans, so set the width in px or rem.
- Show an empty value as an em dash with an accessible name ("None"). Do not leave a cell blank.
- Join a number and its unit with a non-breaking space: "12&nbsp;GB".

### Behavior

- Change layout for narrow screens with CSS breakpoints. Do not change state, such as a view, a page size or `open`, from the viewport width in JavaScript: the server cannot know the width, and the change overwrites a bound prop.
- A component that changes layout by its own width uses a container query on itself, not a viewport breakpoint, so it lays out the same in a 20rem panel on a wide screen as on a phone. Pagination and ActionSet do. A set of actions that can't fit its labels stacks or wraps; it does not squeeze them.
- Give a container query fixed widths, not breakpoints estimated from the content, such as one per action count. `container-type: inline-size` stops the box from sizing to its content, so the docs say that a parent that sizes to its content needs a width. Browsers without container queries (Safari 15.4) get a plain layout that works without them. SelectionBar flattens its actions below 672 px and keeps a wrapped list otherwise ([#5883](https://github.com/carbon-design-system/carbon-components-svelte/pull/5883)).
- `size`, `kind`, `invalid`, `warn`, `disabled`, `readonly`, skeletons and `Layer` work as in related components. Form controls pass `tests/form-field-contract`.
- A field's look is `variant`: `"default"`, `"fill"` (no bottom border) or `"ghost"` (no border, and no fill until hover or a value). A field drawn on another surface, such as a toolbar's search, uses one of these looks, not rules of its own. A look that drops a border makes it `transparent`, so the field keeps its height and forced colors still draw the edge.
- A disabled component shows every part as disabled: text in `$text-disabled`, icons in `$icon-disabled`, no hover, and no focus on its items. It disables its own controls; for slotted content, it sets `inert` on the slot region or documents that the consumer disables it. A read-only component keeps its text color and blocks changes. An unavailable item inside an enabled composite (a menu item, a toolbar button) is a different case: it stays focusable with `aria-disabled`.
- Where an alignment rule conflicts with the built-in layout of a Carbon component used inside, such as a field label's position, keep the Carbon layout and say so in the pull request.
- Overlays move to a portal when a container would clip them. A container with a `transform` or `content-visibility: auto` also clips in-place menus. Set `portalMenu` on menus inside one.
- Do not size an overlay or a panel with `100vw`: it includes a classic scrollbar, so the box runs under it. Use `100%` of the containing block.
- A titled surface uses `Section` one level below the page, so its headings nest.

## API

- **Data in, no mutation.** Take arrays and objects as props. Assign new values; do not edit the consumer's objects. Return changes through `bind:`. Examples: `rows` and `selectedRowIds` on DataTable, `nodes` and `expandedIds` on TreeView. Do not change a bound value on mount. Ids the component cannot resolve yet, such as checks under a node that has not loaded, stay in the value until their data arrives.
- **Data array with a per-item slot** for collections that need search, filtering, virtualization or reordering. A child component per item cannot be sorted or virtualized. Use child components for other cases. See [Code style](code-style.md).
- **Cancelable events for user actions.** Dispatch moves, pastes, sorts and closes with `{ cancelable: true }`, synchronously. `preventDefault()` cancels the action. Example: `click:overflow` on TagSet. To let a consumer skip a default action, dispatch a cancelable event rather than adding an opt-out prop.
- **Events and state props, not action callbacks.** Report an action with an event, and let the consumer drive async state through props such as Button's `loading` and Modal's `primaryButtonLoading`. Do not add callback props for actions (`onClick`, `onConfirm`, an `onSubmit` that returns a promise). Function props that map or decide are fine: `itemToString`, `shouldFilterItem`, `valueText`.
- **No console warnings.** Do not warn about misuse with `console.warn`. Degrade gracefully and document the requirement on the docs page: TileGrid sets `role="group"` only when it has a name.
- **Exported helpers.** Put logic that consumers may need without the component (serialize, validate, evaluate, apply a change) in a pure function with no DOM access, exported from the package. It must run on the server. Examples: `toCsv`, `toHierarchy`, `fuzzyMatch`.
- **Actions for consumer markup.** Components cannot take actions. Put the action on a wrapper element and select the items inside it. Examples: `rovingFocus`, `dismiss`.
- **Strings as props.** Every visible or announced string is a prop. Reuse the name and signature from a related component (`*Text` props, `translateWithId`). A component with `translateWithId` resolves the prop, then the function the app set once with `setTranslateContext`, then its English default; a function that returns no value for an id keeps the English text. Every English default is listed in `i18n/strings.json`, which `bun run build:strings` regenerates, and `tests/i18n/hard-coded-english.test.ts` fails on literal English left in markup.
- **Enums for variants** (`selectionMode`, `size`, `kind`). Use a boolean only for a true on/off state. A look is an enum even when it starts with two forms, because more follow: Search has `variant="ghost"`, not `borderless`.
- **`id` prop.** Default it to `useId("component-name")`, and derive inner ids from it. A parent whose children take their own default ids starts a scope with `createIdScope(id)`. Do not build ids from consumer data: a space in an id breaks `aria-activedescendant` and `aria-controls`. Use the item's index. List each derived id a consumer may target (a label's `for`, `aria-controls`, `returnFocusTo`) in the `id` prop's JSDoc, and add it to the contract test beside the IdScope sweep, which fails when a listed id goes missing ([#5891](https://github.com/carbon-design-system/carbon-components-svelte/pull/5891)). Other derived ids are internal and may change.
- **No writes to props.** Store measured values in internal variables.
- **`$$restProps`** go on the primary element; for a form field, `class` and `style` go on its root, so layout classes such as margins affect the whole field. A consumer `aria-label` replaces the default `aria-labelledby`.

### Props

These names apply to new components and new props. Shipped components keep their names; do not rename existing props without keeping the old name as an alias.

| Kind | Name | Examples |
| :--- | :--- | :--- |
| Visible text | `{part}Text` | `labelText`, `helperText`, `emptyText` |
| Text read only by assistive technology | `{part}Description` | `iconDescription`, `loadingDescription`, `badgeDescription` |
| Assistive text built from values | `{part}Description` as a function with a named default | `countDescription(count, limit)` |
| Text both shown (in a `title` or tooltip) and read | `{part}Text`, or a `{part}Text` function | `colorNameText(color)` |
| Text for each state of a two-state control | one `*Text` prop per state | `onText`, `offText` |
| Text built from values | `{part}Text` as a function with a named default | `pageRangeText(start, end, total)` |
| Heading of a surface | `titleText` | A `title` prop also sets the native `title` attribute through `$$restProps` |
| On/off state | an adjective | `open`, `expanded`, `disabled`, `readonly`, `invalid`, `loading` |
| Visual hiding | `hide{Part}` | `hideLabel` |
| Name for a part with no visible label | `labelText` with `hideLabel` | A list title that only screen readers hear |
| One of several forms | a string enum | `kind` for meaning, `size` for scale, `variant` for look |
| Field look | `variant`: `"default"`, `"fill"` or `"ghost"` | Search; ToolbarSearch uses `"ghost"` |
| One selected item | `selectedId` | |
| Several selected items | `selectedIds`, `expandedIds`, `checkedIds` | |
| Form value | `value` | |
| Collection | `items` (list), `nodes` (tree), `rows` and `headers` (table) | |
| Size of a collection that is only partly loaded | `totalItems`, `-1` when unknown | Pagination, VirtualList |
| Shape of a box | `ratio`: a named ratio or `"WxH"` | AspectRatio, CardMedia, TileGrid |
| Map from an item | `itemTo{Thing}` | `itemToString`, `itemToId` |
| Decision callback | `should{Verb}` returning a boolean | `shouldFilter` |
| Placement | `align`, in floating-ui form | `"bottom-start"`, `"end"` |
| Class on a floating box | `tooltipClass` on a tooltip, in place and in a portal; `popoverClass` on a popover | Button, Toggletip ([#5892](https://github.com/carbon-design-system/carbon-components-svelte/pull/5892)) |
| Side of a part beside another | `"start"` or `"end"`, never `"left"`, `"right"` or `"inline"` | Toggle's `labelPosition="end"` |

- Fields of data items follow the same names as props. A TreeView node's `badgeDescription` is what screen readers hear for its `badge`.
- Use `open` for content that floats above the page (menus, popovers, modals, panels). Use `expanded` for content that pushes the page (disclosures, tiles, tree rows).
- Do not use negative booleans (`prevent*`, `no*`). Name the behavior: `closeOn={["escape", "outside"]}`.
- Do not select by index. An index changes when items are sorted, filtered or reordered. The same goes for state inside the component: see [State over time](#state-over-time).
- Internal booleans are adjectives (`open`, `focused`). Reserve `is` and `has` for functions.

### Events

- Name the main state change with a verb in the present tense: `change`, `select`, `open`, `close`, `toggle`, `expand`, `collapse`, `sort`, `move`, `remove`. Dispatch it before the change when it can be canceled.
- A component with more than one bindable value dispatches `{noun}:change` for each, with the noun in kebab case: `active-cell:change`, `selection:change`.
- An event from one inner element is `{event}:{part}`, with the part in kebab case: `click:row`, `mouseenter:trigger`.
- A failure is `{action}:error`: `copy:error`, `download:error`.
- `detail` is always an object: `{ id, item }` for items, `{ trigger }` for open and close, `{ from, to }` for moves. Close triggers use the values the library already sends: `"escape-key"`, `"outside-click"`, `"close-button"`, `"programmatic"`.

### Slots

- A slot that replaces a prop's content is `{prop}Children`: `labelChildren`. Slot names are camelCase so they map to Svelte 5 snippets.
- Position slots use logical sides: `{part}Start`, `{part}End`.
- `actions` holds a group of buttons. `action` holds exactly one.
- A slot inside a wrapper element hides the wrapper with `:empty { display: none }`. Svelte can't wrap a slot in `{#if}`, and `$$slots.x` is true once the consumer passes the slot, even when its content renders nothing. Keep whitespace text out of the wrapper so `:empty` matches ([#5883](https://github.com/carbon-design-system/carbon-components-svelte/pull/5883), [#5893](https://github.com/carbon-design-system/carbon-components-svelte/pull/5893)). Test it as described in [What to test](testing.md#what-to-test).
- `empty` renders when there are no items. `noResults` renders when a filter matches none. A component with both states has both slots.
- A slot for a custom trigger passes one object to spread on it, such as `let:triggerProps` with its `id`, `aria-*` attributes and handlers.
- A text slot inside a flex row, such as a link, button or menu item, renders in one wrapper element (`__label`, `__text`, `__link-content`). Without it, each icon, tag and text run in the slot is a separate flex item: they touch, an icon shrinks when the text wraps, and a tag truncates. Give the wrapper a gap, `flex-shrink: 0` on icons and tags, and `align-items: flex-start` so they line up with the first line of wrapped text.
- Slot content inside a link or button must not be interactive: a nested link or button is invalid HTML. The docs say so in the component's usage table. An icon in the slot that shows status, not decoration, gets a `title` so it adds to the control's name.

### Data props or child components

| Use a data array and a per-item slot when | Use child components when |
| :--- | :--- |
| The count is large or unbounded | The count is small and fixed |
| Items need search, filtering, sorting, virtualization or reordering | Items keep the order of the markup |
| Data comes from a server and selection is by id | Items are written by hand |
| Items have one shape | Each item is different |
| The server render must show the final state | The consumer controls layout between items |

- Combine them where it helps: a data array with a per-item slot (`let:item`), or a data array with `itemTo*` accessors so consumers do not reshape their data.
- Child components that register with a parent batch the registration (`batchStoreUpdates`). Their first-render state comes from props or `$$slots`.
- Use separate props for a few independent values (`primaryButtonText`, `primaryButtonDisabled`). Use an object when the values come from data together (`headers`). Use a slot when a group grows past about three related props.
- More than about 25 public props means the component should split into parts.

## Keyboard and accessibility

### Pattern and markup

- Choose a [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern before you write markup. Document each deviation and its reason.
- Use native elements where they fit: `button`, `a`, `input`, `select`, `dialog`.
- Do not put a `role` on a `ul` or `ol` whose children stay `li`. The role replaces the list, so screen readers drop the item count, and axe flags each `li` (`listitem`). Name a list with `aria-labelledby`.
- Give every control an accessible name. Connect helper and error text with `aria-describedby`; join multiple ids with spaces.
- Expose state with `aria-expanded`, `aria-selected`, `aria-checked`, `aria-pressed`, `aria-current`, `aria-invalid` and `aria-busy`.
- Use `aria-disabled` for items that must stay focusable while unavailable, such as menu items and toolbar buttons. Ignore their activation in the handler.

### Focus

- A composite widget (listbox, grid, tree, toolbar, tablist, radio group) has one tab stop. Arrow keys move focus inside it.
- Use roving `tabindex` when items receive DOM focus. Use `aria-activedescendant` when focus must stay in a text input, as in a combobox.
- Do not add `tabindex="0"` to native buttons and links so Safari's Tab reaches them. Safari skips them unless the user turns on "Press Tab to highlight each item" or presses Option-Tab, and that choice is theirs. Button keeps its `tabindex="0"` default only for parity with Carbon React. An e2e test that counts Tab presses branches for WebKit.
- Every focusable element shows the focus ring from `@include focus-outline("outline")`.
- Nothing draws over the focus ring: no bar for the current item, no sticky header, no pinned column. An item that takes focus scrolls fully into view first. See `e2e/focus-ring-cover.test.ts`.
- The focus ring follows the keyboard. Hover and clicks draw fills, never the ring. A region that takes focus only so the keyboard can reach or scroll it (a tab panel, a wide table, a log) rings on `:focus` and drops the ring on `:focus:not(:focus-visible)`, so a click on its text leaves it plain. Do not move focus after a pointer click unless Carbon React does. [`pointer-focus-ring.test.ts`](../e2e/pointer-focus-ring.test.ts) checks this on every fixture.
- When you port a v11 rule tied to a state (`--highlighted`, `--selected`, `:focus`), find when Carbon React sets that state, and match it. React's Downshift reducer ignores hover, so its `--highlighted` ring only follows the keyboard.
- Opening a dialog or panel moves focus into it. Closing it returns focus to the trigger, or to a documented fallback if the trigger was removed.
- A component that returns focus takes `returnFocusTo`, an element or a function, with one meaning everywhere: when it resolves to an element, focus goes there, over the trigger; when it resolves to nothing, focus returns to the trigger ([#5873](https://github.com/carbon-design-system/carbon-components-svelte/pull/5873), [#5890](https://github.com/carbon-design-system/carbon-components-svelte/pull/5890)).
- After an item is removed, move focus to the next item, then the previous item, then the container. When a control goes away because it was pressed, focus moves to what took its place. It never falls back to the page.
- Do not move focus on hover, on timers or on data updates.
- A component that opens itself, such as a coachmark on page load, does not move focus. It moves focus only when the user opened it.

### Keys

| Key | Action |
| :--- | :--- |
| Arrow keys | Move one item. In a 2D grid, move one cell. Left and Right swap under `dir="rtl"`. |
| Home / End | First / last item. In a grid, first / last cell in the row; with Ctrl, first / last cell in the grid. |
| Page Up / Page Down | Move one visible page in long lists and grids. |
| Enter | Activate the item, or open it. |
| Space | Toggle selection or a checkbox; activate a button. |
| Escape | Close the innermost open layer and return focus to its trigger. Clear a filter only if nothing is open. |
| Printable characters | Type-ahead to the next matching item (`typeahead.js`). |
| Shift + arrow keys | Extend a multiple selection. |
| Ctrl/⌘ + A | Select all, in multiple selection only. |

- Do not bind single-character shortcuts at the document level (WCAG 2.1.4). Use `keyboard-shortcut.js` with a modifier, and scope shortcuts to the focused component unless they are documented as global.
- Check a list of shortcuts one entry at a time. In `["mod+k", "/"]`, `/` still types in a text field, and `mod+k` works there ([#5877](https://github.com/carbon-design-system/carbon-components-svelte/pull/5877)).
- Every drag operation has a keyboard alternative and a single-pointer alternative (WCAG 2.5.7).
- A component that uses Tab itself, such as a text editor indenting a list, gives a documented way out (Escape, then Tab).

### Announcements and contrast

- Announce results and status with `aria-live="polite"`. Use `assertive` only for errors that block the user.
- Announce each change once. Throttle announcements for streams.
- Send announcements through the shared announcer (`createAnnouncerChannel` in `announcer.js`), not a live region of the component's own. It puts the message inside an open modal dialog the component is in, where a region in the body is out of the accessibility tree.
- Text contrast is at least 4.5:1. Large text, icons, focus rings, selected indicators and borders that identify a control or show its state are at least 3:1 (WCAG 1.4.3, 1.4.11). Borders that only divide the layout, such as dividers and nesting rules, may use `$border-subtle`.
- The component works at 200% zoom and at a 320 px CSS width (WCAG 1.4.10).

### Testing

- Keyboard only, for every feature.
- VoiceOver with Safari. For new ARIA patterns, also NVDA with Firefox or Chrome.
- An `e2e/a11y-<component>.test.ts` that runs axe with `parity(page).toHold("axe")` on each state. Axe checks only what the fixture renders, so the fixture shows every structure the component can make: groups, nesting and each size.
- Prove that a check can fail: remove the ring, the name or the fix once and see it report.

## Motion

- Components do not animate by default. Add motion only when it shows something the user would otherwise miss:
  - where an element enters or leaves (a panel opens, a row expands);
  - that an action completed (a copy confirmation);
  - that work is in progress (a loading indicator).
- Do not animate initial render, hydration, data updates (sort, filter, new rows) or decoration.
- A looping animation, such as a pulsing beacon, stops after at most 5 seconds or a few cycles, and stops at once under `prefers-reduced-motion` (WCAG 2.2.2).
- Measure in a `ResizeObserver` callback and write in the next frame (`createFrameJob`), so a resize does not trigger a ResizeObserver loop error.
- Durations come from the motion tokens: `$duration--fast-01` (70 ms), `fast-02` (110 ms), `moderate-01` (150 ms), `moderate-02` (240 ms), `slow-01` (400 ms), `slow-02` (700 ms). `@carbon/motion` is the source of truth; the vendored v10 Sass set `slow-02` to 720 ms and is corrected to 700 ms.
  - Color, icon and small state changes: `fast-01` or `fast-02`.
  - Menus, expanding rows and small panels: `moderate-01` or `moderate-02`.
  - Full-height panels and modals: `slow-01` at most.
- Easing comes from `motion(standard | entrance | exit, productive)`. Use `entrance` for elements that appear and `exit` for elements that leave. Use `expressive` only on marketing-style surfaces. Where the Carbon component it mirrors uses `expressive`, match Carbon.
- Animate `transform` and `opacity`; they do not trigger layout. Animate a size only on the one element that expands.
- Elements that move together use the same duration and easing.
- Transitions are interruptible. A close during an open reverses from the current position.
- Do not depend on `transitionend` to finish a state change. It does not fire when the duration is 0 or the element is hidden. Use a timeout fallback.
- Under `prefers-reduced-motion: reduce`, remove movement: set durations to 0 for transforms, slides and smooth scrolling. Loading indicators may keep moving, since the motion shows state.
- Motion started from JavaScript (`scrollIntoView({ behavior: "smooth" })`, the Web Animations API, View Transitions) checks `matchMedia("(prefers-reduced-motion: reduce)")`. CSS media queries do not apply to it.

### Svelte transitions

Rules for motion that Svelte's `transition:`, `in:`, `out:` and `animate:` directives run. The CSS rules above still apply to what the transition animates.

- Components animate only through an opt-in `transition` prop typed `undefined | boolean | Params | (Params & { fn })`, default `undefined` (off). `true` plays the component's Carbon preset, an object overrides the preset's params, and `fn` swaps in any Svelte transition. Resolve the prop with `resolveTransition` from `src/motion/`; do not read it in the markup.
- Presets use the transitions in `src/motion/` (`fade`, `slide`, `fly`, `flip`), which take their durations from `duration` (the JavaScript mirror of `$duration--*`, parity-tested against the Sass) and pick the `entrance` or `exit` curve from the direction. Do not import from `svelte/transition` in a component.
- No directive when off. Svelte 3 and 4 remove an element that carries a `transition:` directive one frame late, even at zero duration. Branch the markup: `{#if animated}<div transition:fn={params}>…</div>{:else}<div>…</div>{/if}`, and share the inner markup through an internal component when it is more than a few lines. Nothing waits on a transition event when `animated` is false.
- `|local` goes on the block that toggles the element. An ancestor's `{#if}` suppresses a local transition, so a nested `{#if animated}` inside `{#if open}` plays nothing; flatten it to `{#if open && animated}…{:else if open}…{/if}`.
- `|global` goes on a root the consumer mounts and unmounts (`{#if saving}<InlineLoading transition />{/if}`), so the exit plays. Svelte 3 ignores the modifier; 4 and 5 honor it. When that root also sits inside the component's own `{#if open}`, nest the branches, `{#if open}{#if animated}…{:else}…{/if}{/if}`: the flat `{#if open && animated}` form leaves the element in the DOM on Svelte 3 and 4 when the parent removes the component in the same `close` handler that sets `open` to `false`.
- Finish a state change on `outroend` (`hidePopover()`, pruning a queue entry, returning focus), never on `transitionend`, and only when `animated` is true.
- Under `prefers-reduced-motion: reduce`, a transition returns exactly `{ duration: 0 }` with no `css`, `tick` or `delay`, so Svelte 5 never calls `element.animate()` and 3 and 4 inject no keyframes. Loading indicators pass `reducedMotion: "ignore"`. Read the preference through `shouldReduceMotion()`, which shares one `MediaQueryList` and returns `false` on the server.
- A `transition:` directive passes `{ direction: "both" }` on Svelte 3 and 4 and resolves a function-form config once, after `wait()`, when the outro group is gone. Return a config object, not a function, and use the `standard` curve for `transition:`. Use `in:` and `out:` where the entrance and exit curves must differ.
- `animate:flip` goes on a DOM element in a keyed `{#each}`, only where an item leaves and the survivors close the gap. Do not animate a sort, a filter or new rows.
- Tests spy on the preset through `vi.mock(import("../../src/motion/transitions.js"))` with reduced motion stubbed, and assert exits through `outroend`, since Svelte 3 and 4 call the transition function once per element and reuse its config. A Svelte 5 mount runs the entrance too, so wait it out before testing an exit. Run them on the fake clock in [`tests/utils/transition-clock.ts`](../tests/utils/transition-clock.ts): `useTransitionClock()`, then `advance(ms)` and assert. Testing Library's `waitFor` does not move that clock, and a real-time sleep fails under load. Add an e2e row that opens and closes the surface with `reducedMotion: "reduce"` and asserts `document.getAnimations()` is empty.

## UI text

Follow [Carbon's content guidelines](https://carbondesignsystem.com/building-blocks/foundations/content).

- Use sentence case for labels, buttons, headings, menu items and tooltips.
- Use text last. Show a fact with its position, a number or an icon first, then with a word, then with a sentence. A sorted column needs no "Newest first". What the layout shows goes in the accessible name.
- State facts. Leave out reassurance ("All went well"), reasons nobody asked for, and text that describes the interface.
- Say a thing once. A heading, a label and a body text do not repeat each other.
- Buttons and menu items start with a verb: "Delete", "Add rule", "Export as CSV".
- Use one verb per action: Remove takes an item out of a list, Delete destroys it, Clear empties a field, Reset returns to a saved state.
- Labels and headings are nouns of one to three words, not questions: "Region", "Retention period", "Approvers" rather than "Who decides".
- Placeholders show a format or example. A placeholder does not replace a label.
- Helper text states the constraint in one sentence: "Lowercase letters and hyphens, up to 63 characters."
- Helper text sits below its field, as in Carbon. For a tall group of rows (such as a query builder), it sits under the group's label, before the rows.
- Error text states the problem and the fix: "Enter a port from 1 to 65535." Do not use "Invalid input" or an error code alone.
- Put the word that tells two rows apart first, since the end is what gets cut: "Nordhaven: 318 queued".
- A sentence ends with a period, a fragment doesn't. Do not mix them in one list.
- Empty states say why the area is empty and give the next action.
- Destructive confirmations name the object and the result: "Delete 3 services? You cannot undo this." The confirm button repeats the verb: "Delete".
- Accessible names for icon-only controls describe the action: "Close", "Remove Austin". Do not include the icon name or the word "button".
- Build text that contains numbers with a function prop that receives the values, for example `pageRangeText(start, end, total)`. Translators then control word order and plural forms. Do not concatenate strings.
- Format numbers, dates, lists and units with `Intl`, through `intl-formatter-cache.js` and the component's `locale` prop.
- The full value of cut text can be reached with a mouse, a keyboard and a finger. A `title` covers only the mouse. `Truncate` opens a tooltip on hover, focus and tap. Text that fits gets no tooltip and no tab stop ([#6304](https://github.com/carbon-design-system/carbon-components-svelte/issues/6304)).
- When space runs out, drop content in a fixed order: secondary details first (a time, a count, metadata), then shorten the title with an ellipsis, then show no text and keep the full text in the accessible name and a tooltip.
- Never cut or shorten an action in a row. Counts go first, then the words of a status, whose icon stays. The accessible name keeps all of it. At 192 px, "Show 50 more" had become "Sh…" beside a whole "226 left" ([#6282](https://github.com/carbon-design-system/carbon-components-svelte/issues/6282)).
- Cut where the text doesn't tell items apart: a sentence at the end, a file name in the middle so its ending stays, a path before its last part, and names that share a beginning inside the shared part. Use `Truncate` with `clamp="middle"`, and `sharedStart` for its `clampFrom` in a list. Neighbors must never look alike ([#6300](https://github.com/carbon-design-system/carbon-components-svelte/issues/6300)).
- A cut shows an ellipsis, never half a letter ([#6303](https://github.com/carbon-design-system/carbon-components-svelte/issues/6303)). A text field is the exception while it has focus. The [layout sweep](testing.md#layout-sweep) checks fields, whose text is no text node.
- Never cut a number, date, time or id in the middle. Show it whole or leave it out.

## Icons and pictograms

- Consumers pass icons from `carbon-icons-svelte` through `icon` props typed `IconComponent`. Components use the internal set in `src/icons/`. Do not add an icon package dependency.
- Use 16 px icons in components. Use 20 px in the UI shell header.
- Color icons with icon tokens: `$icon-primary`, `$icon-secondary`, `$icon-on-color`, `$icon-disabled`. Status icons use `$support-*` tokens.
- Hide decorative icons from assistive technology with `aria-hidden="true"`. This includes icons next to text that says the same thing.
- Icon-only controls get their name from `iconDescription` and show the same text in a tooltip, unless the control opens a popover that shows that text.
- Do not show status with color alone (WCAG 1.4.1). Combine color with a shape and text, as `IconIndicator` and `ShapeIndicator` do.
- Use one icon per meaning across the library, for example `Close` to dismiss and `TrashCan` to delete.
- Icons in rows and menus are outlined. Filled icons are for status.
- In one bar, every action has an icon, or none has.
- Mirror icons that point forward or back in right-to-left layouts. See [Conventions](styles.md#conventions).
- Artwork the library draws, such as flags, keeps the details that identify it at every size. A count wins over a minimum shape size: the US flag had 7 stripes and 9 stars, which reads as another flag, until [#5380](https://github.com/carbon-design-system/carbon-components-svelte/pull/5380) drew 13 and 50.
- Use pictograms from `carbon-pictograms-svelte` only for empty states and onboarding, in a slot such as `EmptyState`'s `illustration` slot. They are decorative and hidden from assistive technology. Do not use pictograms as controls or inline with text.

## Data visualization

Start from a chart in `carbon-components-svelte/viz`. When you draw one by hand, say in the pull request what the library lacks. [#6341](https://github.com/carbon-design-system/carbon-components-svelte/issues/6341) lists where the charts don't follow these rules yet.

- The title says the finding. Without one, it names the measure and nothing is highlighted.
- Highlight one series, two at most (`highlight`). The rest is a gray with 3:1 contrast, and the highlighted name is semibold, so it also shows without color.
- A name keeps its color in every chart of a page, also when others are filtered out. A single series is blue.
- A state differs in shape or size, not only in color.
- Name every category. A long name wraps, then turns, then is cut. Only dates and numbers may be left out of an axis.
- Up to four lines carry their names at the end; more get a legend. On a narrow chart, only the highlighted lines are named.
- Green means better, not more. For a cost or a delay, less is better. A change also has an arrow and a sign.
- Large neutral areas use `$border-strong`. The text color is for text and thin marks.
- Text keeps its size when the drawing shrinks, and is at least 12 px. A diagram that doesn't fit scrolls sideways and follows the arrow keys.
- Without data, show the axes and a sentence, with no tick labels and no gridlines. Never draw a value that isn't in the data.
- Compute a figure above a chart from the data of that chart.
- Tables show exact numbers, with the same number of decimals in a column. Short forms such as "6.3K" are for axes.
- A large chart has loading, empty and error states, works with the arrow keys, and can be shown as a table (`view="table"`).

## Forms, filters and messages

### Forms

- Use one column, at most 42rem wide. Only fields that people think of as one thing share a row, such as postal code and city.
- Space shows what belongs together: 24 px from a heading to its first field, 32 px between rows, 48 px between sections and before the buttons.
- Mark the rarer kind of field in words, "(optional)" or "(required)", in its label. Do not use asterisks.
- Do not disable the submit button because something is missing. A press shows what is, and moves focus there.
- An error of one line uses the gap below its field. If it moves the submit button, the click that caused the blur is lost ([#6382](https://github.com/carbon-design-system/carbon-components-svelte/issues/6382)).
- Never lose what people typed: not when a field is hidden, a session ends, a request fails or somebody else saves first.
- A second press while a form is being sent does nothing.

### Search, filters and pickers

- The number of choices decides the control: up to 5 as radio buttons or checkboxes, 6 to 15 in a menu, more in a menu with a search, hundreds in a table with filters.
- A closed field names what is picked: as many names as fit, then "+6" ([#6445](https://github.com/carbon-design-system/carbon-components-svelte/issues/6445)). "All" says how many, and of what.
- A number beside a filter says how many rows there will be after the click, with all other filters on. Zero turns gray and keeps its place.
- Choices filter at once. When an answer takes more than a second, they wait for "Apply" (`FilterPanel` with `mode="batch"`).
- Text that isn't understood never filters. Mark it, say why, and offer the nearest word.
- When nothing is found, say which filter to leave out and how many rows come back: at most three, the fewest rows first ([#6562](https://github.com/carbon-design-system/carbon-components-svelte/issues/6562)).
- A search finds words in any order and ignores accents and case ([#6447](https://github.com/carbon-design-system/carbon-components-svelte/issues/6447)).
- Rows do not move while a list is open. Picked ones go to the top when it opens again.
- A button that acts on what was picked counts it: "Share with 63".

### Files

- Say which types and sizes fit before anyone chooses. Take the text from the props that check them (`fileLimitsText`), so the two can't differ.
- One file that doesn't fit never stops the others. Take those that fit, then name the rest with what to do about each (`FileUploaderRejections`).
- Many uploads have one line for all of them. Under it come the ones that need somebody, then the ones on their way. Finished ones are counted (`UploadList`).
- A lost connection is not an error. The uploads wait in gray and go on by themselves.

### Messages

- A message stands as close as possible to what it is about: the field, the row, the section, then the page. A toast is only for something the user started that ends out of view.
- A toast covers no main button, dialog or panel. While a dialog is open, toasts wait with their time stopped ([#6430](https://github.com/carbon-design-system/carbon-components-svelte/issues/6430)).
- Several messages with one cause are one message with a count. A job is one message that changes from start to end.
- What needs somebody stays in the list until it is solved. Closing the toast does not solve it.
- The title names the thing and what happened, and is enough on its own. An error code goes last.
- A failure gives the cause, then what is still safe, then one way on. Offer "Try again" only when the cause can pass by itself.

## App frame

- Every control of a header can be reached at 320 px and with text at 200%. What doesn't fit moves into a menu, the least important first. See `e2e/header-overflow.test.ts` ([#6397](https://github.com/carbon-design-system/carbon-components-svelte/issues/6397)).
- Links to pages are links in a list, as `HeaderNav` with `links` renders them. Menu roles are for actions ([#6409](https://github.com/carbon-design-system/carbon-components-svelte/issues/6409)).
- One item has `aria-current="page"`. When its group is closed, the group carries the mark.
- A red badge asks somebody to do something. A plain count is gray, or blue on a header button (`BadgeIndicator` with `kind="info"`).
- A navigation that covers the page closes after a choice, and focus moves to the content ([#6408](https://github.com/carbon-design-system/carbon-components-svelte/issues/6408)).
- A pointer that passes shows names and moves nothing. Panels open on a press, as `SideNav` does with `railTrigger="press"`. A rail opens on hover unless you set it ([#6410](https://github.com/carbon-design-system/carbon-components-svelte/issues/6410)).
- A shortcut is shown where its command is: in the menu item, the button or its tooltip. Shortcuts of one character go through `ShortcutProvider`, whose help sheet can turn them off.
- Filters, sorting, the page and the open item are in the address (`queryParam`). Opening an item adds a history step (`addHistory`), so Back closes it. The rest replaces the address.
- Opening an item moves focus to its heading. Closing it returns focus to its row, at the same place in the list. See `e2e/list-detail.test.ts`.
- A name that may be in another script is in a `<bdi>`. `dir="auto"` on its block also moves the name to the other side.

## Async states

### Choose the indicator

| Situation | Indicator |
| :--- | :--- |
| First load of a region | The component's skeleton, at the size of the loaded content |
| Refresh of loaded data | Keep the current content. Set `aria-busy="true"` on the region and show `InlineLoading` or a `ProgressBar` in a fixed slot. |
| Action on one control (save, copy, submit) | `InlineLoading` in the control, for example Button's `loading` prop. The control keeps its size. |
| Whole page blocked | `Loading` overlay. Use it only when no part of the page is usable. |

### Avoid flicker and layout shift

- Show an indicator only if the operation runs longer than about 300 ms. Once shown, keep it for at least 500 ms. Use `createLoadingDelay` (a callback, for a `loading` prop inside a component) or `delayedLoading` (a store) from `delayed-loading.js`. Button, Dropdown, ComboBox, MultiSelect, Search and SearchMenu take `loadingDelay`, wired through `createLoadingIndicator`; Loading and InlineLoading take `delay` and render a waiting spinner hidden, so server HTML holds it. The defaults are `LOADING_DELAY_MS` and `LOADING_MIN_DURATION_MS`. A delayed indicator blocks clicks and sets `aria-busy` at once; only the visual waits.
- Reserve space for indicators, status text and error messages so that showing them does not move other content. Field error text replaces helper text in the same row.
- When the number of rows to come is known, reserve that many, up to one page. When it isn't, reserve one, because an empty or failed result needs one too. The room is there at once; only the skeleton waits.
- Insert new items without moving the content the user is reading. Keep the scroll position anchored, or show a "Show N new items" control instead of inserting above the viewport.
- Render the loading state on the server when data is not available at render time. Do not replace server HTML with a client-only spinner.

### Requests

- Give each request an id or an `AbortSignal`. Ignore responses for requests that a newer request replaced. Pass an `AbortSignal` to consumer callbacks that fetch data.
- On failure, show the error where the operation failed, with a retry action. Keep the data already loaded.
- Optimistic updates apply at once and roll back on failure with a message. A cancelable event lets the consumer reject a change before it applies.
- While a control is busy, use `aria-disabled` and ignore activation, so focus stays on it. `disabled` removes it from the focus order.

## Chat

- People write in bubbles. An assistant answers without one (`variant="plain"`), over the full width, with its name and the AI label. Nobody should mistake one for the other.
- The composer stays where it is and keeps its text while an answer grows, a task runs, or the chat moves from a panel to the full page.
- A new answer never moves what somebody is reading. A question goes to the top of the log and its answer grows below it (`follow="question"`). The log follows the end only when the reader asked for it.
- An answer that ended early keeps its text and says why it ended, with a button to go on.
- When a control disappears because it was pressed, the focus goes to what took its place, or to the field. It never falls back to the page.
- Nothing gets lost: a draft survives closing the chat, "Try again" adds a version and keeps the old one, and a deleted conversation can be brought back.
- An assistant asks before it changes something. The question names the change, how much it touches and what follows from it. The button names the action, not "Yes".
- A suggested message only says what is true now. It never says that something was done.
- An answer that opens on the page stays next to the value it explains and doesn't cover it.
- Every message, name and quote takes its own direction, with `dir="auto"`.
- A name that is shorter than the line doesn't break at its hyphens. A longer one may break anywhere and never widens the page.
- A change has a sign or a line next to its color: plus and minus, an arrow, or an underline. Nothing is crossed out: the old text can be read, in gray or on a light red.
- Code that scrolls sideways has a name and a tab stop. The name of the conversation is the first heading of a full page.

## Timing

Delays and thresholds separate what the user means from incidental movement, and keep the page still while the user acts.

### Constants

Put every default delay in [`src/constants/timing.js`](../src/constants/timing.js), named `*_MS`, with a JSDoc comment that gives the reason. Read the file for the existing constants, and reuse one when the purpose is the same.

### Intent

- Open on hover only after a delay, and close after a grace period. An open and a close cancel each other's pending timer. See `submenu-hover-intent.js` and `tooltip-handoff.js`.
- When one item in a group is already open, open the next one at once (warm handoff). Tooltips do this within `TOOLTIP_SKIP_DELAY_MS`.
- While the pointer moves toward an open submenu, hold the close and any sibling's open. Recheck when the pointer pauses for `SUBMENU_AIM_PAUSE_MS` (`pointer-aim.js`).
- Start a drag only after the pointer moves a few pixels from the press. A smaller movement is a click.
- On touch, open a context menu after a press of about 500 ms with less than about 10 px of movement. Cancel on larger movement so the page still scrolls.
- Run actions on release inside the target. Moving off the target before release cancels the action (WCAG 2.5.2).
- Apply hover delays only to pointers that can hover (`(any-hover: hover)`). A tap toggles.

### Feedback

- Show a pressed, selected or busy state within 100 ms of every input, even when the result takes longer.
- Match the indicator to the expected wait:

| Wait | Indicator |
| :--- | :--- |
| Under 300 ms | None |
| 300 ms to 2 s | Indeterminate indicator, held for at least 500 ms once shown |
| 2 s to 10 s | Determinate progress or named steps, when known |
| Over 10 s | Progress with an estimate, and a way to cancel or continue elsewhere |

- Delaying the indicator is opt-in per component (Button's `loadingDelay` defaults to 0). Components show it at once by default.

### Stability

- Do not insert, remove or move content next to the control under the pointer. Hold the change until the pointer leaves the region or the user scrolls.
- While a change is held under the pointer, announce it to assistive technology at once, and show it as soon as the pointer leaves.
- A row that is settled keeps its place and height. Its button becomes Undo.
- A do-not-disturb mode stops announcements and anything that opens by itself. It still updates counts.
- A counter next to controls ("3 of 12") uses `tabular-nums` and reserves the width of its largest value, so the controls after it do not move.
- A live list (logs, feeds, notifications) stops following new content when the user scrolls away from the end, and shows a control to return to it.
- A layout that collapses items into an overflow menu collapses at one width and expands at a larger one, so a width near the boundary does not toggle it on every resize. Fields shrink to a minimum width (about 8 rem) before any button collapses, since a field cannot move into a menu. The row never scrolls.

### Input pacing

- Debounce requests driven by typing (150 to 300 ms) with `debounce.js`. Respond to the first keystroke at once when the work is cheap. The input stays responsive while a request runs.
- Run scroll, resize and drag work at most once per frame (`raf-throttle.js`, `createFrameJob`).
- A held stepper or arrow key repeats after an initial delay of about 400 ms, then at a faster rate.

### Validation

- Show a field error on blur or on submit. While a field shows an error, check again on every input and clear the error as soon as the value is valid.
- Do not report an empty field the user has not visited until submit.

### Time limits

- A component that sets its own auto-dismiss time makes it grow with the length of the message, with a minimum. Components leave `timeout` to the consumer by default; the docs advise a minimum of about 5 seconds plus reading time for the message, which depends on the language. A notification with an action does not auto-dismiss (WCAG 2.2.1).
- Pause auto-dismiss while the pointer is over the notification, while it has focus, and while the tab is hidden (`pause-on-hover-focus.js`, `timeout-dismiss.js`).
- For an action the user can reverse, run it at once and offer Undo. Ask for confirmation only before an action that cannot be reversed.
- When only part of an action can be reversed, say what stays, what is made again and what can't go back.

## Svelte

[Code style](code-style.md) has the general rules: the legacy API on Svelte 3, 4 and 5, script order, `class:` and `style:` directives, keyed `{#each}` over ids, no new `afterUpdate`, and state per instance.

### Shared utilities

Check `src/utils/` before you write a helper.

| Need | Utility |
| :--- | :--- |
| Drag with pointer capture | `pointer-drag.js` (Splitter, RangeSlider, SidePanel) |
| Element size and visibility | `observeResize`, `observeIntersection` in `shared-observer.js` |
| Batched layout reads and writes | `createFrameJob` in `frame-batch.js` (TextArea, Menu) |
| Virtualized lists | `VirtualList`, `virtualize.js`, `virtual-window.js` |
| Roving focus and type-ahead | `roving-focus.js`, `typeahead.js`, `option-list-navigator.js` |
| Search and match ranges | `fuzzyMatch`, `highlightSegments` |
| Outside click and Escape | `dismiss.js`, `outside-dismiss.js`, `is-outside-click.js` |
| Dialogs | `dialog-lifecycle.js`, `trap-focus.js`, `body-scroll-lock.js` |
| Text direction and placement | `layout-direction.js`, `inline-align.js`, `floating-position.js` |
| Shared timers and listeners | `relative-time-timer-pool.js`, `window-listener-pool.js` |
| `Intl` formatters | `intl-formatter-cache.js` |
| Child registration | `batchStoreUpdates` in `batch-store-updates.js` |
| Keyboard shortcuts | `keyboard-shortcut.js` |
| Screen reader announcements | `announce`, `createAnnouncerChannel` in `announcer.js` |
| Ids that match on the server and client | `useId`, `createIdScope` in `id-scope.js` |
| Focus after an item is removed or moved | `focusHandoff`, `captureFocusTarget` in `focus-handoff.js` (TagSet, FileUploader, DataTable) |
| Links in user text | `safeUrl` in `safe-url.js`, `linkify` in `linkify.js` (LinkifiedText) |
| Data that answers a query | `createAsyncSource`, `createPagedSource` in `async-source.js` (ComboBox's `source`) |
| Rows of a known number, by range | `createRowSource` in `row-source.js` (DataGrid's `rows:request`) |
| Undo and redo | `createHistory` in `history.js` |
| Proposed values, accepted by reason | `createProposals` in `proposals.js` |
| Actions that wait for a connection | `createOutbox` in `outbox.js` |
| Save as you type | `createAutosave` in `autosave.js` (SavingStatus's `autosave`) |
| Wall-clock time in an IANA zone | `zonedParts`, `fromZoned`, `dayKey` in `zoned-time.js` |

### Known issues

- With pointer capture, the `click` after a press fires on the capturing element. Read the target in `pointerdown`. In a draggable item, ignore presses that start on links, buttons and form controls, or those controls stop working.
- `dismiss` registers its pointer listeners a task after it is enabled, so the click that opened a layer does not close it. Do not use it to track a drag: a quick click ends before its listeners exist. Use `pointer-drag.js`.
- Code that measures and adjusts, such as sliding a tooltip into the window, returns early on a zero-size rect and assigns only when the value changes, as the helpers in `fit-align.js` do. jsdom has no layout, so the adjustment never settles, and on Svelte 3 a spread `style` re-fires an observer on every update until the test run times out.
- Safari drops text selected in a focus handler when a click moved the focus. A prop that selects text on focus uses the `preserveFocusSelection` action from `preserve-focus-selection.js`, with a row in `e2e/select-text-on-focus.test.ts`; run that file in WebKit.
- Svelte 5: if a `$:` block assigns a value that an earlier `$:` block reads, the earlier block does not run again in the same flush. Assign state set by a user action in the event handler.
- To act on a change of a value, compare it with the previous value and update the previous value in one `$:` block. Split across two blocks, `$: prevSaving = saving` runs first, since Svelte runs a block that assigns a value before the blocks that read it, and the check never sees the change.
- Svelte 5: once a component assigns a prop that the parent passed without `bind:`, it keeps its own value, even when the new value is equal. A runes parent that later edits its `$state` array in place no longer reaches it. Write a prop only when its value changes, order included, as MultiSelect does with `selectedIds` and TreeView with `checkedIds`.
- Svelte 5: a child's write to `bind:checked={checked[i]}` inside `{#each}` updates the parent's array, which re-runs the `$:` blocks that read the prop in every sibling. Write a bindable prop only when it changes (`if (x !== next) x = next`), and act on a change of the value, not on its current state. `tests/RadioTile/RadioTile.standalone-each.test.svelte` covers it.
- Svelte 3 and 4: `bind:value` with a spread on a `<textarea>` that has text content resets the value. Set the value only through `bind:value`.
- Svelte 3 and 4: a child that receives `prop={undefined}` keeps `undefined` and skips its default, such as `export let id = uniqueId()`. Pass the prop only when it is set: `` {...(id ? { id: `${id}-step` } : {})} ``. Svelte 5 uses the default, so only the Svelte 3 and 4 tests catch it.
- A `<bdi>` or an element with its own `dir` resolves logical properties (`margin-inline-start`, `auto` margins) in its own direction. Put layout margins on its parent.
- `cursor` or `user-select` on a large container restyles every descendant. Set it on the dragged item, or on an element with `contain`.
- `word-break: break-word`, which [`_long-words.scss`](../css/_long-words.scss) sets so long words stay in their column, lowers an element's min-content width to one character. A squeezed flex item or `auto` grid track then breaks a short label such as "Select" a letter a line. Give the item a way to keep its words: `white-space: nowrap` on a short label, `flex-wrap` on the row, or a container query that changes the layout.
- Text placed directly in a flex or grid container is an anonymous item with `min-width: auto`. No rule can select it, so `overflow-wrap` on the container does not let it shrink. Wrap the text in an element.
- A virtualized list cannot be a live region because rows mount and unmount on scroll. Set `aria-live="off"` on the list. Announce summaries from a separate status element, at most once per interval.
- Thousands of tags mount slowly. Render a limited number and show the rest as a count.
- A component that measures text, such as an overflow count, measures again once `document.fonts.ready` resolves. A web font that loads after the first measure changes the text's width but not the container's, so no `ResizeObserver` fires.
- To measure text with a canvas, build the font from `fontStyle`, `fontWeight`, `fontSize` and `fontFamily`, as `clamp-middle.js` does. The computed `font` shorthand is empty in Chrome's forced colors.

## Design checks

Complete every check before you mark a pull request ready for review.

### Visual

Measure positions and sizes in the browser (`getBoundingClientRect`, computed styles). A scaled screenshot gives wrong numbers. An element box does not show where text sits. To find the text, put a zero-height `inline-block` in the line for the baseline, and use canvas `measureText("H").actualBoundingBoxAscent` for the cap height. Use `getBBox` on an icon's paths for its ink. In e2e tests, use `parity(scope).toHold(rule)` from `e2e/helpers/parity.ts` with the rules `aligned`, `pitch`, `fits`, `borders`, `overflow` and `ring`; see [E2E testing with Playwright](testing.md#e2e-testing).

| Check | Method |
| :--- | :--- |
| Carbon spec | Compare with Carbon's spec at the same size and theme. Carbon React's Storybook is a working reference. Record each intentional difference and the reason. |
| States | One fixture shows every size with every state (`invalid`, `warn`, `disabled`, `readonly`, skeleton, active or current, and hidden label, inline and fluid where the component has them), with one field invalid beside valid ones in the same row, and with zero, one and many items. Review them together. A size's type style can outweigh the state rule, so check the active weight at each size. |
| Realistic content | Build the example with content that belongs together: names of real length, neighbors that share a beginning, one long outlier, amounts that add up, zero and many rows. "Item 1" fits everywhere and hides the fault. |
| Cut text | Every cut shows an ellipsis, keeps the end padding, and can be read in full with a mouse, with Tab and with a tap. See `e2e/truncate-reveal.test.ts` and `e2e/truncate-middle.test.ts`. |
| Full size | Look at each state at 2x, one at a time. A contact sheet is for comparing them; a cut letter, a doubled line or a covered ring doesn't show on it. |
| Themes and layers | White and Gray 100 at minimum. `Layer` nested to level 3. |
| Right to left | Test with `dir="rtl"`, using sample values that read differently when reversed ("3 / 4", never "3 / 3"), `dir="ltr"` and no `dir`. Forward and back icons mirror. Inline-axis arrow keys swap. Time and progress run toward the inline end. Add a row to `e2e/rtl.test.ts`. Include a cut Latin name and a message in the other language. |
| Forced colors | Chromium with `forced-colors: active`. Draw rings only on the focused or selected item; a ring on every cell hides which one is active. Structural edges, such as a card's 1 px border or a field's resting box, stay: without them a field or card disappears in forced colors. The focus ring is wider than those edges so it stands out. A picture's frame, such as a flag's or a swatch's, is part of the picture, not an edge: the layout sweep's nested-edge check skips images and `forced-color-adjust: none` elements ([#5858](https://github.com/carbon-design-system/carbon-components-svelte/pull/5858)). Show selection with a `Highlight` border; forced colors remove background fills. Draw lines with `CanvasText`. Draw progress as an element with a system color; forced colors remove `background-image`. `forced-color-adjust: none` inherits, so set it on one element only. An item that opts out to paint `Highlight` and `HighlightText` sets `transition: none` in that forced rule. Its `background-color` or `color` transition starts from the unforced Carbon color, so for a few frames the selected text is unreadable ([#5860](https://github.com/carbon-design-system/carbon-components-svelte/pull/5860), [#5861](https://github.com/carbon-design-system/carbon-components-svelte/pull/5861)). Add a row to `e2e/forced-colors.test.ts`. For a state change, read the first frame after it, not a polled final value, as the `firstFrames` rows do. A `transparent` border that only holds a place is drawn there too; set it to `Canvas`. |
| Narrow containers and long text | 320 px viewport, a narrow panel, and long words, URLs and log lines. Render the component in fixed-width boxes (240, 320 and 480 px) and in rows that shrink: a flex row, and an `auto` grid track beside `minmax(0, 1fr)` text. Check both ways: nothing spills past its column, and no word that fits its row is broken across lines. See `e2e/long-words.test.ts`, `e2e/pagination-fit.test.ts` and `e2e/reflow.test.ts`. For a row with an action, add 192 px and German labels. |
| Adjacent components | Render beside related components at each size. Heights and baselines must align. |
| Consumer overrides | A consumer rule with one class overrides the library rule. See `e2e/consumer-override.test.ts`. |
| CSS | Run `bun run check:css:compare --report <dir>` and approve intended changes. Run `bun run check:css:size`. See [Size growth](styles.md#size-growth). |

### Interaction and accessibility

| Check | Method |
| :--- | :--- |
| Keyboard | Use every feature without a pointer, following [Keyboard and accessibility](#keyboard-and-accessibility). Focus stays in the component after a delete, a disable, or a virtualized unmount. |
| ARIA pattern | The pull request names the APG pattern and each deviation. Example: color swatches use `listbox` because in a `radiogroup` arrow keys select each swatch they pass. |
| Screen readers | Test with VoiceOver, and NVDA for new patterns. Add an axe test in `e2e/a11y-<component>.test.ts`. |
| Target size | At least 24 × 24 px (WCAG 2.5.8), or a documented exception. |
| Touch | Works with touch input. Controls that appear on hover also appear on focus, and always appear under `(any-hover: none)`. A touch screen changes the area that answers to a press, never the look: no larger rows, buttons or text. Under `(pointer: coarse)`, a control smaller than 44 px answers in the empty space around it, up to 44 px or halfway to the next control. Add it to `css/_touch-areas.scss` and to `e2e/touch-areas.test.ts`. The exceptions are 16 px text where Safari would zoom into the field (`CodeEditor`), key hints that a phone has no key for (`CodeHint`), and the full-screen list of `HeaderSwitcher` on a phone. |
| Motion | Each animation has a reason from [Motion](#motion). Test with `prefers-reduced-motion: reduce` emulated in Chromium. |
| Text | Markup contains no hard-coded English. Strings follow [UI text](#ui-text). |
| Icons | Decorative icons are hidden from assistive technology. Status uses color, shape and text. See [Icons and pictograms](#icons-and-pictograms). |
| Async | Throttle the network in DevTools and test first load, refresh, slow response, failure and a superseded request. Nothing moves when an indicator appears. See [Async states](#async-states). |
| Timing | New delays live in `src/constants/timing.js`. Nothing moves under the pointer while the user acts. See [Timing](#timing). |

### State over time

Tests mostly cover the first render, so check what happens when something changes after it.

| Check | Method |
| :--- | :--- |
| Props | Each prop still works when it changes after mount. `tests/prop-changes.svelte5.test.ts` checks this. |
| Items | The highlight, the focus, an open row and a pending edit belong to an id, not a position. With each of them active, sort, filter and remove items. A position is fine only until the list changes. |
| Unmount | Timers, animation frames, observers, listeners and requests stop, also when the component goes away in the middle of a drag, a request or an exit animation. |
| Shared behavior | A rule that two components follow is one function in `src/utils/`. When you fix a copy, fix or merge the others in the same pull request. |

### Server rendering and layout shift

| Check | Method |
| :--- | :--- |
| Server HTML is final | A `*.ssr.test.ts` using `renderSSR` shows selection, sizes and classes in the server HTML. Derive first-render state from props and `$$slots`. Child registration does not run on the server. See [Server rendering tests](testing.md#server-rendering-tests). |
| Hydration | A `*.hydrate.test.ts` with empty `diffIgnoringIds`, `identity.pct` of 100, empty `settledDiff` and no `brokenRefs`. See [Hydration tests](testing.md#hydration-tests). |
| No shift on mount | Add a case to `e2e/ssr-layout.test.ts`. For components that measure and collapse content (overflow menus, fitted toolbars), record CLS with a `layout-shift` `PerformanceObserver`. Maximum 0.005. |
| Skeleton size | Add a case to `e2e/skeleton-swap.test.ts`. The skeleton and the component have the same height. |
| Stable ids | Server and client generate the same ids. Add a compound component to `tests/IdScope/Families.test.svelte` and `FAMILIES` in `tests/IdScope/families.ts`, with an `id` on the root and none on its children; the sweep server-renders and hydrates each one. `tests/IdScope/IdScope.coverage.test.ts` fails when a parent sets a context its `useId` children read but starts no scope; exempt one only with a reason. See also `tests/SsrLayout/StableIds.ssr.test.ts`. |

### Dates and times

- Store dates as instants. Compute the day and time with `Intl` and an optional IANA `timeZone`.
- Store all-day ranges as day numbers from local date parts. The range then covers the same days in every time zone and across DST changes.
- Document whether `end` is inclusive or exclusive.
- On 23- and 25-hour days, lay out the grid by local clock time. Keep an event's elapsed duration when it moves.
- Typed text never becomes a date or time that isn't in it. If it can't be read, keep it as typed and put an example in the error ([#6435](https://github.com/carbon-design-system/carbon-components-svelte/issues/6435)).
- A day or time that can't be picked says why: on hover, with the keyboard, and when it is typed ([#6443](https://github.com/carbon-design-system/carbon-components-svelte/issues/6443)).
- Use "tomorrow" and "next week" only when they are true on the calendar. Otherwise count ([#6440](https://github.com/carbon-design-system/carbon-components-svelte/issues/6440)).
- When people in several time zones are involved, show a time with its place, and use the offset of the chosen day, not today's ([#6441](https://github.com/carbon-design-system/carbon-components-svelte/issues/6441)).

## Performance checks

### Order

1. **Count calls first.** To show that work does not run, count the calls. Assert zero calls for equal input and one call for changed input. See [Counting redundant work](performance.md#counting-redundant-work).
2. **Time in production mode.** Run `bun run test:perf <file>`. Svelte 5 dev mode inflates timings 5 to 10 times.
3. **Benchmark pure functions.** Add a case to `bench/` and run `bun run bench:ab`. See [Performance benchmarks](performance.md).
4. **Measure layout and frames in a browser.** Build for production. Use statius with Chromium. Alternate base and change runs, report medians, count layouts with CDP, and repeat at 4x CPU throttling. See [Measuring in a browser](performance.md#measuring-in-a-browser).
5. **Check for leaks.** Mount and unmount in batches. Compare listener counts and heap size between batches.

### Targets

Report these values in the pull request. Give the data size for each value and the size at which the target is no longer met.

| Interaction | Laptop | 4x CPU throttling |
| :--- | :--- | :--- |
| Key press (arrow keys, type-ahead) | < 4 ms | < 16 ms |
| Scroll and drag | 1 frame; no long tasks; no blank frames | Same |
| Open, expand, filter | < 50 ms | < 200 ms |
| Streaming append (logs, messages) | p99 frame time ≤ 16.7 ms | Report |
| Mount at the largest expected size | Report | Report |

### Techniques

The general techniques (virtualizing, iterating ids and rendered rows, shared observers and listeners, batched layout, deferred and plain per-item markup, cached `Intl` objects) are in [Code style](code-style.md#best-practices) and [Performance benchmarks](performance.md). For composite components, also:

- **Increase overscan** when a large batch of rows arrives in a virtualized list.
- **Keep the active item mounted.** It holds focus and the tab stop. With frozen rows or columns, compute the scroll position and call `focus({ preventScroll: true })`.
- **Lazy-load only what an interaction opens.** A child that renders only after the user opens it, such as TagSet's "View all" modal, can load with a dynamic `import()` in the browser. Markup that a prop shows must be in the server HTML, so split it into its own component instead. A heavy field that only some values of a prop need, such as the calendar of a `date` condition in ConditionBuilder, can load late behind an `inert` stand-in: the field's own markup and classes with the same value, so nothing moves and the server HTML still says it. Compare the two in a test, as [`DatePickerStandIn.ssr.test.ts`](../tests/DatePicker/DatePickerStandIn.ssr.test.ts) does. Load it as soon as the prop asks for it, not on the first click. [`lazy-imports.test.ts`](../tests/lazy-imports.test.ts) fails when a host also imports such a part directly. A failed load (offline, or after a deploy) leaves the part closed and tries again on the next open.
- **Update incrementally.** After an edit to a large document, reprocess the changed part. Reprocess the whole document when input pauses. Record undo entries at the start of each typing burst.

## Pull requests

- Open the pull request as a draft, titled `feat(<scope>): add <Component>`.
- Start the description with a usage example. Then list **Findings**: what the work showed, with measurements where they exist.
- Add a screenshot table: White and Gray 100, then right to left and forced colors. Add 320 px if the layout changes.
- For a design change with several parts, use one commit per part and post one comment per part: the rule it applies, quoted with its section, and before and after crops at 2x of the same region.
- List deferred work and the reasons.
- Follow the [New component checklist](component-docs.md#new-component-checklist) and [Example conventions](component-docs.md#example-conventions). Use `Stack` and `Box` for layout in examples.
