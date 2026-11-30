# Code style

This guide covers how code in `src/` is written: its conventions and names, the Carbon v11 size aliases, the component layout, typing with JSDoc, and adding a component.

## Best practices

Conventions used across `src/`. Follow them in new and changed code.

Parity with Carbon v11 is the floor. Where this library can do better than Carbon React, in DX, implementation or performance, do it. Never accept a weaker design to get past a repo rule, a test or a budget. Change the rule explicitly instead, and say why. CssGrid reads v11's `--cds-grid-*` properties so a value on any ancestor wins, and the custom-property rule changed to allow v11's defaults as fallbacks ([#4083](https://github.com/carbon-design-system/carbon-components-svelte/pull/4083)). The grid then outgrew the fixed CSS size ceilings, so [#5000](https://github.com/carbon-design-system/carbon-components-svelte/pull/5000) replaced them with a per-PR growth limit rather than move the grid out of `all.css`.

Comments:

- Do not add trivial comments. If a comment restates what the code already says, delete it or improve the code instead.
- Reserve comments for non-obvious behavior: Svelte reactivity edge cases, ARIA placement, workarounds for Carbon v10 gaps. See loop guards in [`ContentSwitcher.svelte`](../src/ContentSwitcher/ContentSwitcher.svelte) and the duplicate-dispatch guard in [`Checkbox.svelte`](../src/Checkbox/Checkbox.svelte).

Patterns:

- Use `function` declarations in `<script>`. Declare handlers, defaults, and logic as functions rather than inline in markup. Named functions give stable references for default prop values (see `defaultShouldFilter` in [`ComboBox.svelte`](../src/ComboBox/ComboBox.svelte)).
- Avoid `afterUpdate`. It runs after every DOM update and is easy to loop in Svelte 5. Prefer `$:` reactive statements with guards, event handlers, `onMount`, or `tick()` for DOM reads. Legacy code may still use `afterUpdate` for scroll-sync or measurement; do not add new uses without a strong reason.
- When moving a `dispatch(...)` from `afterUpdate` to `$:`, timing changes. `afterUpdate` ran after the DOM commit; `$:` runs during the flush. A throwing handler can abort the rest of that flush. Update internal `prev` state first, then `tick().then(() => dispatch(...))`, and snapshot values for the callback (`const next = value`). See [`FileUploader.svelte`](../src/FileUploader/FileUploader.svelte), the storage components, and [`Theme.svelte`](../src/Theme/Theme.svelte). Keep cancelable, user-driven dispatches synchronous.
- Under Svelte 5, legacy `afterUpdate` can run before a keyed `{#each}` in the same component patches its rows. A DOM read there sees the previous window. Wait for `tick()` before reading. See `stampSpacedRows` in [`VirtualList.svelte`](../src/VirtualList/VirtualList.svelte).
- Reset cached positional state (scroll offset, highlighted index, measured sizes) reactively when its source collection changes, not just on open/close. A value cached against the old list, such as a scroll position into pre-filter results, silently points past the end of the new one. Use a `$:` guard comparing against the previous length or identity.
- Do not assign to a variable that a `$:` statement derives. The next flush recomputes it from its inputs, so the manual write is dead at best and misleading at worst. Change the inputs instead. `DataTable`'s `selectAll` is derived from `selectedRowIds`; clearing the selection is enough.
- Put component-level JSDoc first (`@restProps`, `@slot`, `@template`), then **all `export let` props** (each with its own JSDoc), then **imports**, then local logic. See [`Button.svelte`](../src/Button/Button.svelte) and [`Box.svelte`](../src/Box/Box.svelte).
- Keep small, component-specific helpers inline in the `<script>` block. Extract to `src/utils/` only when the logic is shared across components or complex enough to unit-test in isolation. See [`debounce.js`](../src/utils/debounce.js) and [`is-outside-click.js`](../src/utils/is-outside-click.js). Token primitives such as [`Text.svelte`](../src/Text/Text.svelte) and [`Box.svelte`](../src/Box/Box.svelte) map props to utility classes and inline styles directly; their themeable rules live in `css/_type.scss`, `css/_box.scss`, and related partials.
- Check `src/utils/` before hand-rolling a helper. Hover-intent timers ([`createDelayedSetter`](../src/utils/delayed-setter.js)), index wrapping and clamping ([`moveIndex`](../src/utils/move-index.js), [`clampIndex`](../src/utils/clamp-index.js), `clamp` in [`numeric-format.js`](../src/utils/numeric-format.js)), shared `window` listeners ([`addPooledListener`](../src/utils/window-listener-pool.js)), portal tooltip gaps ([`iconTooltipPortalGaps`](../src/Portal/icon-tooltip-portal-gaps.js)), value comparison ([`deepEqual`](../src/utils/deep-equal.js): `Date` by time, arrays and plain objects walked, functions and non-plain objects such as `Map`, `Set`, DOM nodes, and class instances by identity), and [`noop`](../src/utils/noop.js) all exist and are already used by sibling components. Confirm the edge cases match before swapping: `createDelayedSetter` runs a non-positive delay synchronously, not as `setTimeout(fn, 0)`, `clamp` checks `max` before `min`, which differs from two sequential `if`s when the bounds cross, and `deepEqual` deliberately returns `false` for two different `Map`s or DOM elements even when they look alike, since neither exposes its state as own enumerable keys.
- Create `Intl` objects lazily and reuse them. Construction is the expensive part: the first `Intl.Segmenter` on a page costs about 12 ms in Chromium, and `localeCompare` with an options argument builds a new collator on every call. Cache formatters with [`intl-formatter-cache.js`](../src/utils/intl-formatter-cache.js), hoist a collator out of the sort comparator, and skip the segmenter when a cheap check settles the answer (see `firstGrapheme` in [`initials.js`](../src/utils/initials.js)).
- Let a build drop an optional feature that pulls in other modules. A build-time specializer such as [severan](https://github.com/metonym/severan) (`optimizeComponents` in carbon-preprocess-svelte) can only remove code that the component's props make unreachable:
  - Turn the feature on with a prop, not with data. `virtualize={false}` can be evaluated at build time; `items.length > 100` can't.
  - Create the feature's helper the first time it's needed (`let w = null; $: if (enabled && !w) w = createW();`), and give the rest of the component a plain value until then, as ComboBox, Dropdown, and MultiSelect do with `unwindowedMenuState` in [`menu-window.js`](../src/ListBox/menu-window.js). A `const w = createW()` at startup, a `$:` that calls into it, or work done before a `dispatch` always stays.
  - Do this only for a helper that pulls in other modules. The listbox menu window brings the virtualization and height-measuring modules with it, about 3.5 kB gzipped. A single-file helper such as `createLoadingIndicator` saves under 100 B, which isn't worth the indirection.
- Keep the conditions that choose a branch readable at build time, so a specializer can drop the branch and the CSS only it uses:
  - Write a condition from the inputs that decide it, not by negating a combined flag. In [`Button.svelte`](../src/Button/Button.svelte), `!usePortal`, where `usePortal = hasTooltipContent && !hideTooltip && effectivePortalTooltip`, stays unknown whenever `hasTooltipContent` is, as with a `loadingDelay`, even when `effectivePortalTooltip` is known. `hasTooltip` reads `!effectivePortalTooltip` instead, which folds to `false`. Likewise ComboBox, Dropdown, and MultiSelect render `VirtualWindow` under `shouldVirtualize && isVirtualized`: `isVirtualized` comes out of the menu window's state, so on its own it kept `VirtualWindow` in every build, 0.8 kB gzipped in an app passing `virtualize={false}`.
  - When a component renders another and already knows what the child would work out at runtime, pass it as a literal prop. Modal, SidePanel, and ModalHeader always portal their close button's tooltip, so they pass `portalTooltip` instead of leaving Button to combine the modal context with a clipping measurement. On a page with one Modal, that takes prop-aware CSS from 39.60 to 31.38 kB.
  - Don't leave a callback as the only writer of state a branch reads. A specializer can't run a timer's, observer's or subscription's callback, so the value stays unknown even when the props make it constant. Derive it in `$:` for the case that doesn't need the callback, and read the callback's value only where it can differ: `$: showSpinner = loadingDelay > 0 ? delayedLoading : Boolean(loading)` in [`Button.svelte`](../src/Button/Button.svelte). Before, every Button shipped `Loading`. Across the six components with a `loadingDelay`, severan's Carbon example lost 1.3 kB of JS and 1.2 kB of CSS, gzipped. A flag that mounts a child lazily is the same: only OverflowMenu's hover and focus handlers set `tooltipMounted`, so its tooltip branch reads `hasTooltip && tooltipMounted` ([`OverflowMenu.svelte`](../src/OverflowMenu/OverflowMenu.svelte)), and a menu with a `menu` slot or no `iconDescription` drops `PortalTooltip`, 1.5 kB gzipped where nothing else bundles it.
  - Hand a value on through context as a `writable` the provider sets only from `$:`, and read it as `$store`. DataTable sets `$: $tableSize = effectiveSize` ([`DataTable.svelte`](../src/DataTable/DataTable.svelte)), so a specializer follows the table's `size` into each Toolbar, and a Toolbar in `<DataTable size="medium">` drops its `xs` and `small` classes. A write from a handler, or a child that sets the store, keeps every value. Hand it on as `readonly(store)` when no child should write it.
  - Read a context by a key the build can read: a string literal, or a constant from [`context-keys.js`](../src/constants/context-keys.js). One `getContext` with a key built at runtime, in a rendered component or in any `.js` module, leaves every context value unknown.
  - Check a branch with the specializer instead of reasoning about it. Render the component with the props in question through carbon-preprocess-svelte's `optimizeComponents({ report: true })`, which lists the child components each one `no longer renders`, and compare the gzipped JS before and after. What folds isn't always what looks constant: Switch's `hasIcon`, reassigned in a `$: if` that also tells its parent, folds, and so does a value destructured from a helper over props such as `resolveValidationVisibility`, but a value read out of a helper's state, like the list-box menu window's `isVirtualized`, doesn't.
- Prefer `||` over `??` for a fallback whose input is a possibly-empty string. `??` only substitutes on `null`/`undefined`, so a prop that defaults to `""` (`minLabel`, `maxLabel`, and similar text props) still passes the empty string through unchanged instead of falling back. `Slider`'s `formatRangeLabel` had exactly this bug (`label ?? numericValue`, shipped in a release) while the near-identical `RangeSlider` copy used `label || numericValue` and rendered correctly.
- Before extracting a helper duplicated across sibling components to `src/utils/`, diff every copy line by line. Matching names and parameter shapes do not guarantee matching behavior: copies drift as one component picks up a fix or feature the other doesn't. `Tabs`'s scroll-overflow check carries a Firefox sub-pixel epsilon that `TabsVertical`'s otherwise-identical copy never got. Extract once every copy is confirmed identical; where they've drifted, fix the bug in its own commit first, then extract. Some superficially similar helpers are not safe to merge at all: the tooltip claim/release logic in `Button`, `CopyButton`, `TooltipIcon`, and `TooltipDefinition` shares a name and purpose but differs in delay semantics per component, so leave those separate rather than forcing one abstraction. A tooltip that only labels its anchor on hover and focus (icon-only `Switch`, `Tab`, and `ToggleButton`, `PasswordInput`'s toggle, `HeaderAction`, `FileUploaderButton`, `Tag`, `Truncate`) uses [`createAnchoredTooltip`](../src/utils/anchored-tooltip.js) or the `AnchoredTooltip` component, which bring the tooltip group handoff and Escape (WCAG 1.4.13). Use them for a new one. Every icon tooltip is hoverable: it waits a short leave delay, a portalled one stays open while the pointer is on it, and an inline one ignores clicks ([`ignoreTooltipClicks`](../src/utils/tooltip-clicks.js)) so it never presses the trigger under it. Where a tooltip covers another control, the pointer on that part closes it at once ([`closeOverControls`](../src/utils/tooltip-cover.js), and `PortalTooltip`'s `cover` event), so the click reaches the control. Move focus with [`focusQuietly`](../src/utils/focus.js) when a component moves it on its own, such as a dialog's first focus or focus returned to a trigger. A tooltip claims focus through `claimFocus` from [`createTooltipHandoff`](../src/utils/tooltip-handoff.js), which stays closed for that focus.
- Forward DOM events with bare `on:click` / `on:focus` (no handler) on the underlying element ([`Button.svelte`](../src/Button/Button.svelte)).
- Interpolate attribute values with Svelte's attribute syntax, not template literals: `id="{treeId}-{id}-subtree"`, not ``id={`${treeId}-${id}-subtree`}``. Keep template literals only when a value needs nested quotes or logic the shorthand can't express (see `aria-label` in [`PinCodeInput.svelte`](../src/PinCodeInput/PinCodeInput.svelte)).
- Compound components use `setContext` / `getContext` with `carbon:` keys ([`CheckboxGroup.svelte`](../src/Checkbox/CheckboxGroup.svelte)). Put a key that another family reads in [`context-keys.js`](../src/constants/context-keys.js), and keep family-local keys inline. For a group whose children register themselves, expose `{ items, register(item), unregister(id), update(id, patch) }` on the context, where `items` is a `writable` store of registered entries. Order entries by DOM position at registration time, not mount order, since children can mount out of DOM order when conditionally rendered. Use [`insertByDomOrder`](../src/utils/sort-by-dom-order.js), which appends after one `compareDocumentPosition` check and only re-sorts when a child arrives out of order; re-sorting the whole list on every registration is quadratic (1,770 comparisons for 60 tags). See `UserAvatarGroup` / `UserAvatar` and `TagSet` / `Tag`. When a child needs to trigger a group-level action, such as a close button the group must react to, add a `notify*` method to the context and call it in addition to the child's own local dispatch, so the component still works standalone outside the group. Route every mutator (`register`, `unregister`, `update`) through [`batchStoreUpdates`](../src/utils/batch-store-updates.js). Mixing a direct `items.update(...)` with a batched call can read a stale array. See [Batching child registration](performance.md#batching-child-registration).
- Take first-paint state from props, `$$slots`, or the markup of the element that needs it, not from children that register. The server writes a parent's markup before its children render and never runs their registration, so registration only corrects the page after hydration, and the layout jumps. A [hydration test](testing.md#hydration-tests) shows the jump in `settledDiff`. Each `Tab` renders from its own props, and a set grows tall when CSS finds a secondary label with `:has()` ([`Tab.svelte`](../src/Tabs/Tab.svelte)). ContentSwitcher reads its `iconOnly` prop until its switches register ([`ContentSwitcher.svelte`](../src/ContentSwitcher/ContentSwitcher.svelte)). The fluid DatePicker cell marks itself `--fluid--neutral` ([`DatePickerInput.svelte`](../src/DatePicker/DatePickerInput.svelte)). A host with a filled `decorator` slot starts with its AI surface class ([`Card.svelte`](../src/Card/Card.svelte)). When no markup can carry the state, read the children with `:has()` (see [Conventions](styles.md#conventions)).
- Prefer a data-array prop (`items`, `tags`) plus a per-item slot when the collection needs bulk operations that only make sense on structured data: search, filtering, virtualization, reordering (`ComboBox`, `MultiSelect`, `TreeView`). Prefer child composition, real component instances as `<slot />` children, when items are simple, independently-styled elements a consumer would reach for standalone (`Tag`, `UserAvatar`); `UserAvatarGroup` / `TagSet` register those children via context instead of taking a data array.
- Take an `id` prop that defaults to `useId("component-name")` from [`id-scope.js`](../src/utils/id-scope.js) and derive every inner id from it (`{id}-title`). A component with no `id` prop uses `$$restProps.id ?? useId("component-name")`. Call `useId` while the component initializes, never in a handler. A parent that renders or slots children with their own default ids calls `createIdScope(id)` (or `createIdScope($$restProps.id, "component-name")`), so the children derive from it and the markup is the same on every render. `tests/IdScope/IdScope.coverage.test.ts` checks this for every parent that sets a context. Use `uniqueId()` only for a key that never reaches the DOM. See [`Tabs.svelte`](../src/Tabs/Tabs.svelte) and [`InlineNotification.svelte`](../src/Notification/InlineNotification.svelte).
- Key `{#each}` blocks, for example `(item.id ?? index)` (see [`RecursiveList.svelte`](../src/RecursiveList/RecursiveList.svelte)).
- For large lists, iterate ids, not objects. In Svelte 5's legacy mode, an `{#each}` over objects treats every item as changed whenever the array is reassigned, so a sort or filter re-runs every row's markup even when no row changed. Iterating a primitive id array and looking the row up by id lets a reorder only move rows. See `rowIdsToRender` in [`DataTable.svelte`](../src/DataTable/DataTable.svelte), which cut a 1,000-row sort from about 61 ms to 45 ms. Svelte 3 and 4 compare keyed items by reference and don't have this cost. The lookup must hold every id the loop renders. Build the ids and the lookup from the same source, or index any rows the lookup is missing before rendering. When the two drift apart, a missed `get()` throws mid-render ([#5657](https://github.com/carbon-design-system/carbon-components-svelte/issues/5657)).
- In `src/utils/`, prefer pure, DOM-free functions for layout, geometry, and state-decision math (see [`virtualize.js`](../src/utils/virtualize.js)). They are unit-testable in isolation, so edge cases get covered once in a util test instead of through expensive component renders.
- ComboBox, Dropdown, and MultiSelect share listbox behavior (virtualization, keyboard navigation, outside-click) through `src/utils/`. When you change shared menu behavior, apply and test the change in all three. The per-component wiring is parallel but not abstracted.
- Use Carbon v10 markup: `bx--` BEM classes in templates; SCSS patches use `$prefix` and tokens. See [Custom styles](styles.md).
- Do not add themeable styles in per-component `<style>` blocks (see [Custom styles](styles.md)).
- Svelte drops a scoped selector that matches nothing in the template, so a rule on an attribute or class set from script needs `:global(...)` around that part: `.preview-viewer:global([data-offscreen])` in [`Preview.svelte`](../docs/src/components/Preview.svelte).
- Use the legacy Svelte 5 API. Components use `export let`, `$:`, and `createEventDispatcher`. Do not introduce runes (`$state`, `$derived`, `$effect`) unless the project explicitly migrates.
- Bind per-iteration values once with `{@const}` inside `{#each}` blocks, then reuse them across the markup instead of recomputing inline. See `isSelected` / `isExpanded` / `rowClassValue` in [`DataTable.svelte`](../src/DataTable/DataTable.svelte) and `actualIndex` in [`ComboBox.svelte`](../src/ComboBox/ComboBox.svelte).
- Keep reactive inputs visible in `$:` and `{@const}` expressions. Svelte 3/4 track dependencies by the identifiers in the statement, so `$: x = compute()` or `{@const x = compute(item)}` where `compute` closes over other component state never re-runs when that state changes (Svelte 5's signals hide the bug locally, but the compatibility suites will not). Pass the state as arguments (`compute(item, isAtSelectionCap)`) or keep the expression inline.
- Use `Set` / `Map` for membership and id lookups instead of `.includes()` / `.find()`. The O(1) lookup matters in components that can hold large datasets. See the `selectedRowIdsSet` / `nonSelectableRowIdsSet` sets in [`DataTable.svelte`](../src/DataTable/DataTable.svelte) and the `itemsById` map in [`ComboBox.svelte`](../src/ComboBox/ComboBox.svelte).
- Row virtualize and pagination bound the DOM, not derived per-row records. Walk the painted window (`rowsToRender`) when building cell maps and similar objects, not the source `rows`. Hide-mode still paints every mounted row. A four-column mount fixture will not catch rows×columns allocation. See `buildCellsForPaintedRows` in [`DataTable.svelte`](../src/DataTable/DataTable.svelte).
- A window held open by spacer elements, as in TreeView and VirtualList's `spacerTag`, stays in normal flow. Three things follow:
  - The browser's scroll anchoring reacts when row heights disagree with the offsets, so scrolling stalls or jumps back. Rows that can wrap need measured heights. A window moved by `transform` does not hit this.
  - A border box leaves out margins. A row advances by its height plus its margins: ContainedList items are 48px tall but advance 47px.
  - Spacers count for `:first-of-type` and `:last-of-type`. Render the end spacer only while rows follow the window, so the true last row keeps its styles.
- Keep a virtualized window ahead of the browser. The browser scrolls on the compositor and paints the new position before the `scroll` event reaches the component, which happens once per frame. A window that covers only the current viewport flashes blank space whenever one frame moves farther than `overscan`. Render ahead in the direction of travel (`scrollDelta` in [`virtualize.js`](../src/utils/virtualize.js)). For jumps no lead can cover, such as a scrollbar drag, pin the window with [`virtual-window.js`](../src/utils/virtual-window.js) (`optimizeFastScroll`).
- Overscan rows are rendered, not visible. Decide whether a row is in view from the viewport, never from the rendered range. Counting overscan as visible left the keyboard highlight below the menu's edge when keys arrived faster than frames. See `scrollHighlightedIntoView` in [`virtualize.js`](../src/utils/virtualize.js). Bring a clipped option fully into view only for the keyboard. The pointer can only reach an option it can see, so scrolling for a hover moves the list out from under it. See `scheduleHighlightScroll` in [`menu-window.js`](../src/ListBox/menu-window.js).
- A pinned window moves only when the component renders. Code that writes `scrollTop` and then reads row positions must call `syncPinnedWindow` in between, as `scrollTo` in [`menu-window.js`](../src/ListBox/menu-window.js) and [`scrollIntoViewWithin`](../src/utils/scroll-into-view-within.js) do.
- Do not clip a sticky layer with `overflow: hidden`. That makes the layer a scroll container, so `scrollIntoView`, focus, and find-in-page scroll the layer instead of the list. Let the scroll container clip. In Chromium, content that overflows a sticky element does not extend the scroll range either, so [`VirtualWindow.svelte`](../src/VirtualList/VirtualWindow.svelte) stretches the spacer to rendered measured rows. It skips rows of known height, since reading their geometry forces a layout on every scroll.
- Gate expensive lookups by state. When an O(n) array computation is only needed in a certain state (on open, on hover), compute it imperatively in that state rather than in an always-on reactive statement or derivation. ComboBox still empties `filteredItems` while closed. While open, `filterMode` chooses hide (keep option nodes, `hidden` the misses) vs remove. Same tradeoff as DataTable. Do not invent a third filter model.
- Guard imperative work by value, not identity. Svelte treats objects, arrays, `Date`s, and functions as always changed, so a `$:` that reacts to an object prop re-runs whenever the consumer hands over a new but equal value. Declarative markup absorbs that for free, since Svelte only writes an attribute whose value differs. A side effect does not: calling into a third-party instance, recreating an observer, re-sorting a list, or rebuilding an index pays the full cost every time. Compare against a `prev<Name>` with [`deepEqual`](../src/utils/deep-equal.js) before doing the work. For large collections use a cheaper purpose-built check instead (`rowsEqual` in [`data-table-utils.js`](../src/DataTable/data-table-utils.js), `isSameCollection` in [`menu-window.js`](../src/ListBox/menu-window.js)), since a deep walk of 10,000 rows can cost more than it saves. See `optionChanged` in [`DatePicker.svelte`](../src/DatePicker/DatePicker.svelte): flatpickr's `set()` rebuilds the whole day grid, and 200 equal `minDate` updates went from 400 `set` calls to 0.
  - A new-but-equal value does not come from every parent render. Svelte re-evaluates a markup expression only when one of its dependencies is invalidated, and skips equal primitives. Measured over 50 parent updates:

    | Consumer code | Child re-runs |
    | --- | --- |
    | `prop={new Date(2024, 0, 1)}`, a constant | never |
    | `prop={new Date(year, 0, 1)}`, `year` set to the same number | never |
    | `prop={build(config)}`, `config` reassigned to an equal object | every time |
    | `$: derived = ...` re-running for another reason, `prop={derived}` | every time |

    The real triggers are values rebuilt in `$:`, forwarded through a wrapper or `{...spread}`, or read from an object that gets reassigned. Reproduce a finding through one of those before calling it a problem, and do not write "on every render" in a commit or doc unless the constant case re-ran too.
  - A collection prop that arrives as the same reference may have been mutated in place: `items.push(item); items = items`, or a Svelte 5 `$state` array edited without reassignment. Svelte 5 still re-runs a legacy `$:` that reads the prop, because it reads props deeply. Never treat `prev === next` as unchanged. Compare against a copy of the old contents instead, such as `originalRows` in `DataTable`, `prevItemsSnapshot` in `MultiSelect`, or `stableNodesFingerprint` in `TreeView`. When the contents did change, pass a new reference downstream, a copy or a version counter. Handing the same array back skips every later `$:` that compares by reference. Keep the array you copied from in its own variable (`rowsSource` in [`DataTable.svelte`](../src/DataTable/DataTable.svelte), `nodesSource` in [`TreeView.svelte`](../src/TreeView/TreeView.svelte)), so a later `items = items` with nothing changed still compares against it rather than against the copy.
- Observe size and visibility through [`shared-observer.js`](../src/utils/shared-observer.js), not a `new ResizeObserver` per instance. `observeResize(element, callback)` and `observeIntersection(element, callback, options)` return an unsubscribe function, and every instance on the page shares one observer, so all callbacks run in one batch. With an observer per instance, each callback flushes Svelte on its own and forces a layout: 50 `CodeSnippet`s took 51 layouts to mount, and 2 on the shared observer. To queue a fresh measurement later, unsubscribe and observe again, since observing delivers an initial callback (see `observeOverflow` in [`Tabs.svelte`](../src/Tabs/Tabs.svelte)). Keep a dedicated observer only when the shared one can't express it, such as an `IntersectionObserver` whose `root` is the component's own scroll element ([`ScrollGradient.svelte`](../src/ScrollGradient/ScrollGradient.svelte), one observer for its four sentinels). Within a component, still use one observer of a type for related targets: Svelte does not order independent `$:` statements, so one block's `.disconnect()` can race another's `.observe()`.
- Listen for Escape on `window` with `dismiss`, and turn it on with the open state itself. A handler on the component's root alone misses Escape after a mouse open in Safari, which does not focus a button on click. Defer only the outside-click listener. `dismiss` already holds it for a task, so the click that opened the layer doesn't close it. Toggletip held the whole `dismiss` back a frame, so an Escape pressed before that frame did nothing, and its e2e test failed under CI load ([#5775](https://github.com/carbon-design-system/carbon-components-svelte/pull/5775)).
- Batch layout reads and writes across instances. A per-instance `requestAnimationFrame` that writes a style, then reads `scrollHeight`, forces one layout per instance. [`createFrameJob`](../src/utils/frame-batch.js) runs every scheduled job's stages together: all reads, then all writes, then all reads, so the page pays one layout between stages. Growing `TextArea`s went from 205 layouts to 9 for 50 fields.
- Moving `bx--visually-hidden` from a container onto one of its children is a layout change. The container's margins, padding, gap, and min-width stay behind. Moving it from ProgressBar's label row onto the label text so value text could stay visible left an empty row and an inline indent ([#4315](https://github.com/carbon-design-system/carbon-components-svelte/issues/4315)). Hide the container too when nothing visible remains in it, as Carbon React does for the whole label row. Unit tests only see the class, so add a case to [`e2e/hidden-label.test.ts`](../e2e/hidden-label.test.ts) for any component with `hideLabel`.
- Build closed and collapsed content on first use, then keep it. Hidden content still costs: `display: none` skips layout and paint but not creation, memory, `querySelectorAll` walks, or teardown, and `visibility: hidden` (Carbon's closed modals) is laid out as well. Gate it with a keep-alive flag that flips on the first open and never back, not `{#if open}`, which rebuilds on every open and drops form values and scroll position. See `openedOnce` in [`AccordionItem.svelte`](../src/Accordion/AccordionItem.svelte) and `subtreeRendered` in [`TreeViewNodeList.svelte`](../src/TreeView/TreeViewNodeList.svelte). Keep in the DOM what something else depends on while closed: `aria-controls` / `aria-labelledby` targets (defer their contents, not the element), form participants (see the next item), shells that animate open or closed, and children that report state to a parent as they mount (`selected` options in a `ContextMenu` group, the current page in `SideNavMenu`).
- Build lazily only behind the component's own open action. Don't trim what tests, scripts, and assistive tech can reach without opening it, such as a native `<select>`'s options. A Pagination page select that held two options until hover made `user.selectOptions(select, "5")` throw, and set the page to 0 under `fireEvent.change` ([#4657](https://github.com/carbon-design-system/carbon-components-svelte/pull/4657), closed).
- Register page-level listeners once per component tree, not once per nested instance. A `<svelte:window on:…>` in a component that nests itself runs at every level: each `ContextMenu` submenu added its own window `contextmenu` listener that returned straight away, so every right-click ran one handler per submenu ([#4673](https://github.com/carbon-design-system/carbon-components-svelte/pull/4673)). Register it from the root (in `onMount`, removed on destroy) or through [`addPooledListener`](../src/utils/window-listener-pool.js).
- `{#if open}` vs `display: none` is a form-participation contract, not only a layout choice. Unmounted controls drop out of `FormData`; CSS-hidden ones do not. MultiSelect used CSS hide so option checkboxes survived native POST ([#1742](https://github.com/carbon-design-system/carbon-components-svelte/issues/1742)); the closed menu now unmounts like ComboBox. If you unmount a closed overlay that used to serialize, put always-mounted fields on the selection, not on the option list. Do not restore CSS hide to get form POST back.
- Do not clobber external props. Never write internal or measured values back into an exported prop. A consumer may `bind:` to a prop to control behavior, and overwriting it silently breaks that control. Measure into an internal fallback and fall back to it only when the public prop is unset. See `measuredMaxHeight` / `measuredPadding` in [`ExpandableTile.svelte`](../src/Tile/ExpandableTile.svelte) and the `showMoreLess` handling in [`CodeSnippet.svelte`](../src/CodeSnippet/CodeSnippet.svelte). This is the prop-facing counterpart to the `afterUpdate` guidance above.
- Wrapping an imperative library (see [`create-calendar.js`](../src/DatePicker/create-calendar.js)):
  - Merge consumer callbacks with the component's own, never spread them over. `...options` after `onOpen: carbonHandler` silently deletes the component's handler, and with it whatever state it maintained. Merge at creation AND on every later update, since the library's setter replaces the whole list.
  - Check what the library returns on failure. flatpickr catches its own init errors and returns `[]`, which is truthy. Normalize a failed init to `null` at the boundary.
  - Latch async creation. If creating the instance awaits anything, a second reactive run can build another instance on the same element before the first resolves. Guard with a `creating` flag, and use an epoch counter to discard an instance that finished after a rebuild was requested.
  - Options the library reads only at creation need a rebuild path, not a setter call. Keep one `recreate*()` helper that destroys, resets the `prev*` trackers, and lets the reactive block create again.
  - Undo your own DOM moves before the library's `destroy()`. If the component relocated a library-owned node, put it back in an `onDestroy` hook first. flatpickr's teardown unwraps `calendarContainer.parentNode`, and after a relocation that was Carbon's own container.
  - Do not assume a setter is cheap or idempotent. Read it. flatpickr's `set()` always redraws, and `minDate` / `maxDate` redraw twice.
  - Pass each instance its own copy of any array or object option the library or a plugin mutates. flatpickr copies its defaults shallowly, so every instance shared one `ignoredFocusElements` array, and the range plugin pushed its second input into it. Every range picker ever mounted stayed in memory with its detached page tree.
- Name internal boolean state as a bare adjective or participle (`open`, `focused`, `truncated`, `initialRender`), not with an `is`/`has` prefix. Reserve `is`/`has` for predicate functions, such as the [`isOutsideClick`](../src/utils/is-outside-click.js) util, and for exported props that already use them (public API, unchanged), such as `isSelected` / `isExpanded` in [`DataTable.svelte`](../src/DataTable/DataTable.svelte) and `isFluid` in [`TextInput.svelte`](../src/TextInput/TextInput.svelte).
- Prefer enums over booleans for props. When a prop selects among mutually exclusive variants, or the set of variants may grow, use a string-union prop instead of several boolean flags. It keeps states exclusive and extensible. See `kind` and `size` in [`Button.svelte`](../src/Button/Button.svelte). Keep booleans for genuinely binary, independent toggles such as `disabled` and `open`.
- Apply classes with the `class:` directive, not string concatenation or template literals. Use `class:bx--name={true}` for classes that are always present and `class:bx--name--modifier={condition}` for conditional ones. This keeps each class on its own line and the toggling logic readable. See [`TextInput.svelte`](../src/TextInput/TextInput.svelte): `class:bx--form-item={true}` (always) alongside `class:bx--text-input-wrapper--inline={inline}` (conditional).
- Forward `$$restProps` to the most important element. When a component has a clear primary element with the most customizable props, such as the `<input>` or `<button>`, spread `{...$$restProps}` onto it so consumers can set attributes like `name`, `placeholder`, or `data-*` on the element they care about. See the `<input>` in [`TextInput.svelte`](../src/TextInput/TextInput.svelte). Only when there is no such element does it go to the wrapper (top-level element), as in [`Tile.svelte`](../src/Tile/Tile.svelte). A form field puts a consumer `class` and `style` on its root, and the other rest props on the control: `$: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);`. Add an `@restProps` tag, since sveld reads the element type from a `$$restProps` spread.
- Name slots in camelCase. No dashes: a hyphenated slot name will not map to a Svelte 5 Snippet. Use `labelChildren`, not `label-children`.
- Mirror the shadowed prop in the slot name. When a slot overrides the content a prop renders, name it after that prop. Svelte forbids a slot from matching an exported prop name exactly, so suffix it with `Children`: the `labelChildren` slot shadows the `labelText` prop. See `<slot name="labelChildren">` in [`TextInput.svelte`](../src/TextInput/TextInput.svelte).
- Make every string a user sees or hears replaceable through a prop. Give a function prop a named `function` default, and reuse the name and signature a sibling already has: PaginationNav takes the same `pageText` and `pageRangeText` as [`Pagination.svelte`](../src/Pagination/Pagination.svelte). Give a string a default only when it is right in every use, such as "Close". Leave a name that depends on the content unset, so axe reports it, rather than guess one such as "Actions".
- Set dynamic styles with the `style:` directive, not inline `style` strings or template literals: `style:left="{x}px"`. See [`ContextMenu.svelte`](../src/ContextMenu/ContextMenu.svelte) and the thumb position in [`Slider.svelte`](../src/Slider/Slider.svelte).
- Swap arrow keys that act along the inline axis under `dir="rtl"`. Left raises a `Slider` and expands a `TreeView` row, as in React Aria. Resolve the direction with `resolveLayoutDirection` from [`layout-direction.js`](../src/utils/layout-direction.js) when the key arrives: the element's nearest `dir` attribute first, as in the CSS, so a plain `dir` inside a `LayoutDirection` wins, then the `LayoutDirection`, then the computed direction. Nothing reports a `dir` change on an ancestor, so a value read at mount goes stale. `inlineKey` returns the key as an LTR page reads it, and `rovingFocus` and `createMenubar` take an `rtl()` callback. See `treeKey` in [`TreeView.svelte`](../src/TreeView/TreeView.svelte).
- Keep numbers and counts in their own order. Without that, an RTL page moves the sign of "+12%" to the far side ("12%+"). Wrap a formatted number in `<bdi>` with the direction of the locale that formatted it, as BigNumber does with `localeDirection` from [`locale-direction.js`](../src/utils/locale-direction.js). Take the direction from the locale, not the text: `Intl` output can start with a left-to-right mark, and Arabic digits have no strong direction. Give a pure count such as "+7" or "99+" `dir="ltr"`, as [`TagSetOverflow.svelte`](../src/TagSet/TagSetOverflow.svelte) and [`UserAvatarGroupOverflow.svelte`](../src/UserAvatarGroup/UserAvatarGroupOverflow.svelte) do. Do not use a bare `<bdi>` for text with no strong characters. Browser engines resolve its direction differently.
- Place floating content by inline side, read when it opens or the drag starts. A submenu opens toward the inline end, `start` and `end` alignment props name the trigger's inline sides, and a resize drag flips its sign. Map them to physical sides before they reach a `left` or a physical class. Reuse the placement helpers instead of new math, so every overlay fits by the same rules. They already handle a box with no layout and an anchor scrolled out of the window:
  - [`menu-placement.js`](../src/utils/menu-placement.js): `fitMenuAxis` places a menu along one axis, `menuSide` picks an in-place menu's block side by the rule a portalled menu follows, and `fitIntrinsicAlign` picks a menu's start, end or center alignment.
  - [`fit-align.js`](../src/utils/fit-align.js): `horizontalBounds`, `shouldFlipAlign` and `fitPopoverAlign` fit a popover to the box around it, `sidePlacement` names the placement a portal put it in, `windowShift` slides it back into the window (`slideIntoWindow` keeps doing so for a portalled tooltip's body), and `clippedBy` finds the box that cuts it off.
  - [`inline-align.js`](../src/utils/inline-align.js): `physicalAlign` and `popoverPlacement` turn `start` and `end` into physical sides.
- Move an overlay that a box would cut off to a portal by default. Leave `portalMenu` or `portalTooltip` unset for that; `false` keeps the overlay in place, and `true` always portals it. Dropdown, OverflowMenu, TooltipIcon and Toggletip work this way. Two things follow:
  - Consumer CSS that reaches the overlay through a descendant selector stops matching in the portal. `.sidebar .bx--list-box__menu` no longer finds a menu that moved out of `.sidebar`.
  - Key handlers on the component's root no longer see key presses from inside the portal. When focusable content moves into a portal, add a keyboard e2e: focus stays on the active item, and Escape returns focus to the trigger. See [`portal-when-clipped.test.ts`](../e2e/portal-when-clipped.test.ts).
- Keep state per instance. Do not write module-level stores or variables while a component renders: on a server, one request's values leak into the next, and two instances on one page share them. Put per-instance state in context (`setContext` in the owner). SideNav's rail state leaked across requests this way ([#4981](https://github.com/carbon-design-system/carbon-components-svelte/pull/4981)).
- Check whether a difference from Carbon React is deliberate before you change it to match. Read the `// ccs:` comments, `git log -S`, the tests that pin the behavior, `e2e/forced-colors.test.ts`, and this file. If it is deliberate, keep it. Carbon React has bugs of its own, and this library is ahead in places: forced colors, the Toggletip caret, RTL keys in TreeView. Never regress a forced-colors row or an accessibility test for parity.
- When you depart from Carbon React on purpose, say so in a `// ccs:` comment at that line, with the reason. A later change "to match React" then finds it. CopyButton ignored clicks during its feedback so a double click copies once, but no comment said so, and a PR removed the guard for parity ([#5338](https://github.com/carbon-design-system/carbon-components-svelte/pull/5338)).

The `{#if skeleton}` early-return pattern is being phased out. Follow it only when maintaining existing skeleton code.

### Naming conventions

1. Helper files are `kebab-case.js` with a mirrored `kebab-case.d.ts`; components stay
   `PascalCase.svelte`.
2. Named exports only; no `export default` in helpers.
3. Relative imports carry their extension.
4. Functions are declared with `function`; arrows only inline as arguments/property values.
5. Handlers are `handle<Event>` with DOM casing.
6. Component-level DOM refs end in `Ref`; no `El`/`Element` suffix; never `*Ref` for non-DOM values.
7. Previous-value trackers are `prev<Name>`.
8. Internal booleans are bare adjectives.
9. Stores are bare-named; `shared<Prop>` on collision, exposed under the bare context key.
10. Params: `node`, `options`, `callback`, `event`, `index`.
11. Active-item state: `highlighted*` (focus stays on the trigger), `focused*` (item receives DOM
    focus), `selected*` (committed).
12. User-facing text props are `<name>Text`: a string, or `<name>Text(args)` for text built from
    values.
13. Per-item class callbacks are `<part>Class(item)` (`rowClass`, `cellClass`, `dayClass`).
14. Registration claims are `claim<Item>` (`claimTab`, `claimAvatar`).

### Carbon v11 size aliases

Many `size` props use Carbon v10 names. They also accept Carbon v11's names, so code ported from Carbon React gets the right height. A v11 name is an alias only where the component doesn't already use it. A name that collides keeps this library's meaning.

Resolve an alias with the family's helper in [`size-aliases.js`](../src/utils/size-aliases.js), such as `normalizeButtonSize(size)`. Resolve it before the value reaches a class, a child or a context, so children only see this library's names. List the aliases in the prop's `@type` union.

Write each helper as a chain of `if (size === "sm") return "small";` checks. CSS optimizers such as carbon-preprocess-svelte follow these checks and remove the size classes an app never renders. They can't see into a lookup in an exported `Map` or object, so they keep every size class.

| Component | Our names | v11 aliases | Kept on collision |
| :--- | :--- | :--- | :--- |
| Button, ButtonSkeleton, FileUploader, FileUploaderButton, FileUploaderSkeleton | `xs` 24, `small` 32, `field` 40, `default` 48, `lg` 64, `xl` 80 | `sm` → `small`, `md` → `field`, `2xl` → `xl` | `lg` (v11 48), `xl` (v11 64) |
| TextInput, PasswordInput, Select, NumberInput, DatePickerInput, TimePicker, CopyInput, TagInput, their skeletons, Form, InputGroup | `xs` 24, `sm` 32, unset 40, `xl` 48 | `md` → unset, `lg` → `xl` | none |
| PinCodeInput, PinCodeInputSkeleton | `xs`, `sm`, `default` 40, `xl` 48 | `md` → `default`, `lg` → `xl` | none |
| ComboBox, Dropdown, MultiSelect, ListBox, their skeletons | `xs` 24, `sm` 32, unset 40, `lg` 48, `xl` 48 | `md` → unset | none |
| Search, SearchSkeleton, SearchMenu, SearchMenuSkeleton | `xs` 24, `sm` 32, `lg` 40, `xl` 48 | `md` → `lg` | `lg` (v11 48) |
| Accordion, ContentSwitcher, their skeletons, OverflowMenu | `xs` 24 (ContentSwitcher and OverflowMenu only), `sm` 32, unset 40, `xl` 48 | `md` → unset, `lg` → `xl` | none |
| Tag, SelectableTag, OperationalTag, TagSkeleton, TagSet | `xs`, `sm`, `default`, `lg` | `md` → `default` | none |
| Toggle, ToggleSkeleton | `sm`, `default` | `md` → `default` | none |
| Modal, ComposedModal, ConfirmModal | `xs`, `sm`, unset, `lg` | `md` → unset | none |
| TreeView, TreeViewSkeleton | `compact` 24, `default` 32 | `xs` → `compact`, `sm` → `default` | none |
| DataTable, Table, DataTableSkeleton, ToolbarDensity | `compact` 24, `short` 32, `medium` 40, unset 48, `tall` 64 | `xs`, `sm`, `md`, `lg` → unset, `xl` | none |
| Toolbar | `xs` 24, `sm` 32, `default` 48 | `lg` → `default` | none |
| FileUploaderItem, FileDownloadItem | `xs`, `small` 32, `field` 40, `default` 48 | `sm` → `small`, `md` → `field`, `lg` → `default` | none |
| ProgressBar | `sm`, `md` | `small` → `sm`, `big` → `md` | none |

An explicit `md` on a field wins over a parent `Form` size, as any field size does. Components such as ActionSet, Tabs, ContainedList, Pagination, Menu and ToggleButtonGroup (with `xs` 24) already use v11 names.

API, docs, and workflow:

- Never hand-edit generated files. `src/**/*.svelte.d.ts`, `src/index.d.ts`, and `docs/src/COMPONENT_API.json` are produced by sveld and are gitignored.
- Document the public API in JSDoc. Cover every exported prop, event, slot, and rest-props target. See [Typing with JSDoc](#typing-with-jsdoc).
- Update component docs when appropriate. New props, features, and behavior changes need matching `.md` updates. See [Component documentation](component-docs.md).
- Use `$$restProps` + `@restProps` for passthrough attributes (see [`Search.svelte`](../src/Search/Search.svelte)).
- Scope lint and tests to what you changed. See [Checks](checks.md) and [Unit tests](testing.md#unit-tests).

## Component format

Put each component in this layout:

```js
src/Component
│
└───Component.svelte // main component
└───ComponentSkeleton.svelte // Skeleton component (if applicable)
└───index.js // export components
```

Type definitions are generated by sveld. See [Typing with JSDoc](#typing-with-jsdoc).

## Typing with JSDoc

Types live in JSDoc comments, not TypeScript inside `.svelte` files. [sveld](https://github.com/carbon-design-system/sveld) (via `bun build:docs`) reads those comments and writes:

- `src/**/*.svelte.d.ts` and `src/index.d.ts` (consumer types)
- `docs/src/COMPONENT_API.json` (docs site API tables)

The auto-generated Props / Typedefs / Slots / Events tables at the bottom of each docs page come from `COMPONENT_API.json`. JSDoc is the source of truth for API tables; the `.md` file covers usage examples and prose.

### JSDoc tags

| Tag | Purpose |
| --- | --- |
| `@type` | Prop type |
| `@template` | Generic type params (supports defaults: `@template {ComboBoxItem<any>} [Item=ComboBoxItem<any>]`) |
| `@typedef` / `@property` | Item/shape types, event payloads |
| `@bindable writable` / `@bindable readonly` | Two-way and element refs |
| `@event` | Dispatched custom events (with payload type) |
| `@slot` | Named/default slot props |
| `@restProps` | Where `$$restProps` land |
| `@extendProps` | Inherit props from another component (skeleton wrappers) |
| `@default`, `@example` | Docs metadata |

Reference [`ComboBox.svelte`](../src/ComboBox/ComboBox.svelte) for `@template`, `@typedef`, `@event`, `@slot`, and typed props. For generics in plain JS, see [`src/utils/debounce.js`](../src/utils/debounce.js).

### Example

```js
/**
 * Specify the size of the component
 * @type {"sm" | "md" | "lg"}
 */
export let size = "md";
```

### After changing a component's API

Whenever you add, remove, or retype an exported prop, slot, or event (including its JSDoc `@type`), regenerate and verify:

```sh
bun build:docs   # sveld: types + COMPONENT_API.json
bun test:types   # type-check tests/ (svelte-typecheck)
```

`bun setup` already runs `build:docs` once. Repeat `build:docs` only when the component API changes.

`bun build:docs` fails on any sveld diagnostic, so read its exit code. `--no-strict` turns that off, for jobs that only need the types.

When you remove or rename a prop, search `docs/src/pages/framed/` for the old name. The docs examples are type-checked only on PRs that change `docs/`, and Svelte ignores an unknown prop, so a stale one passes until the next docs PR does. `bun run check:fixtures` type-checks the e2e fixtures as strict TypeScript on every PR, after `build:docs`.

### Component script types

`bun test:src-svelte` type-checks the components themselves, scripts and markup, and the `.js` files beside them (`checkJs` under `strict`, through [`tsconfig.svelte-types.json`](../tsconfig.svelte-types.json)), and fails on any type error. Run `bun build:docs` first. It checks types only (`--diagnostic-sources js`), so it doesn't compile: `bun lint:svelte` reports Svelte's compiler warnings, a11y and unused CSS included, and fails on any.

sveld also reads some JSDoc that TypeScript rejects, and `strict` rejects some that sveld reads. Write the form both accept:

| Write | Not |
| --- | --- |
| `@type {X \| undefined}` on a prop that defaults to `undefined` | `@type {X}` |
| `@param` tags on every helper and handler | Untyped parameters |
| An `@type` on `let x = null` or `writable(null)` | No type: the inferred `null` rejects later writes |
| A `bind:this` ref typed as the element it binds: `@type {null \| HTMLDivElement}`, `null \| HTMLElementTagNameMap[Tag]` for `<svelte:element this={tag}>`, or a union for `this={href ? "a" : "button"}` | `@type {null \| HTMLElement}` on a ref bound to one known element, or an element type the ref is never bound to |
| `@template [Id=any]` above `@typedef {object} Item` | `@typedef {object} Item<Id=any>` |
| `@template` for component generics, in a block without a `@typedef` (TypeScript gives a `@template` to the `@typedef` beside it) | `@generics {T extends Item = Item} T` |
| The script's `generics` attribute when a `@template` can't express the generic, as in [`RecursiveList.svelte`](../src/RecursiveList/RecursiveList.svelte): `<script generics="Node extends RecursiveListNode = RecursiveListNode">`. `bun test:types` and editors read it in plain JS too | The same generic in both the attribute and a `@template` (sveld reports it; the attribute wins) |
| `@extendProps {"./Button.svelte"} ButtonProps` | `@extends {"./Button.svelte"} ButtonProps` |
| One `@event` with its `@type`/`@property` tags per block, or `@event {{ trigger: string }} close` | Several `@event` + `@type {object}` groups in one block |
| A typedef the module script uses, declared in the module script | Declared in the instance script |
| `@template {import("../utils/icon-component.js").IconComponent} [Icon=any]` for a component prop such as `icon` | An unconstrained `@template [Icon=any]` |
| A `@slot` prop type that covers every value the slot gets on every path. A slot rendered per visible header also gets empty headers | A type for the common path only |
| `unknown`, or the real type, for a value the code passes along or narrows | `any` |
| `(...args: never[]) => void` to constrain a callback type parameter, with `@param` tags on each callback passed in (it infers `never` otherwise) | `(...args: any[])`, or `(...args: unknown[])`, which rejects a callback with typed parameters |
| A property a library stamps on a DOM node, or that an engine adds to its config, declared on the type: `HTMLElement & { dateObj: Date }` in the helper's `.d.ts` | A `/** @type {any} */` cast at each read |
| `@event {CustomEvent<null>} outroend`, one for each transition event the component forwards (`introstart`, `introend`, `outrostart`, `outroend`), as in [`InlineNotification.svelte`](../src/Notification/InlineNotification.svelte) | No tag: sveld types a forwarded `on:outroend` as `WindowEventMap["outroend"]`, which doesn't exist |

sveld types a ref from its element only when the ref has no `@type`. A declared type ships as written, and where it names an element type the ref is never bound to, `bun build:docs` fails with `sveld/bind-this-type-mismatch` and suggests the type to declare.

sveld writes a `CarbonXContext` type for each `setContext` value. Where it can only infer `any`, or a type with `any` inside it, `bun build:docs` fails with `sveld/context-any-type`:

| Context value | Annotate with |
| --- | --- |
| A store from `writable(undefined)`, `writable(null)` or `derived(...)` | `/** @type {import("svelte/store").Writable<string \| undefined>} */` on the declaration |
| A function, declared outside the object or as a method in it | `@param` tags. Without `@returns`, the return type is read off the body |

Keep `any` where `unknown` would reject a consumer's code: icon props (see [`icon-component.d.ts`](../src/utils/icon-component.d.ts)), item generic defaults such as `Item=ComboBoxItem<any>`, which type `selectedId` when nothing narrows it, and parameter positions in public types such as `Action<HTMLFormElement, any>`. An `any` cast can also hide a wrong read. The DatePicker `view` handler cast the engine config to `any` to read `pickerMode`, which its type didn't declare.

`bun test:src-svelte` ignores a JSDoc cast in a `$:` statement or a template expression, so the cast doesn't fix an error there. Put a `/** @type {T} */` line above the `$:` declaration, or move the expression into a script variable.

## Creating a component

[File an issue](https://github.com/carbon-design-system/carbon-components-svelte/issues) first.

For a complex component (a grid, a tree, an editor, a board, a picker), read [COMPONENT_GUIDELINES.md](../COMPONENT_GUIDELINES.md) too. It covers API design, design and performance checks, and pull requests.

If you add a new component, export it from `src/index.js`:

```diff
export { CopyButton } from "./CopyButton";
export { ComboBox } from "./ComboBox";
+ export { FixedComboBox } from "./FixedComboBox";
export {
  ComposedModal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "./ComposedModal";
```

See [Component documentation](component-docs.md) for the docs checklist.

