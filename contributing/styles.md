# Custom styles (patching Carbon v10)

This guide covers the SCSS that patches Carbon v10: how a partial is written and registered, its conventions, the CSS checks, and the browser baseline.

The library vendors the Carbon v10 SCSS (inlined from `carbon-components@10.58.15` under [`css/vendor/carbon-components/`](../css/vendor/carbon-components/README.md); it is no longer an npm dependency, and `@import "carbon-components/..."` resolves there via the build's sass load path). When a style fix or feature from newer Carbon is missing from the v10 SCSS, or when the Svelte components need a tweak Carbon does not provide, put the patch in a hand-authored SCSS partial under `css/`. These compile into the shipped theme stylesheets. Use them instead of per-component `<style>` blocks for anything that should be themeable.

## Anatomy of a partial

Each patch is a leading-underscore partial (for example [`css/_dropdown.scss`](../css/_dropdown.scss), [`css/_meter.scss`](../css/_meter.scss)) that imports the Carbon variables and mixins it uses, defines a single named mixin, and emits it through Carbon's `exports()` import-once guard:

```scss
@import "carbon-components/scss/globals/scss/vars";
@import "carbon-components/scss/globals/scss/vendor/@carbon/elements/scss/import-once/import-once";

/// Reserve room for `Dropdown`'s clear button next to the chevron.
/// @access private
/// @group components
@mixin dropdown-clearable {
  .#{$prefix}--list-box__field--clearable {
    padding-right: to-rem(72px);
  }
}

@include exports("dropdown-clearable") {
  @include dropdown-clearable;
}
```

The `exports()` key must be unique across the whole build, **including the vendored Carbon keys**. Carbon already claims `exports("dropdown")`, `exports("tooltip")`, `exports("code-snippet")`, and so on; a partial that reuses one of those keys compiles cleanly and emits nothing. That is why `css/_dropdown.scss` exports `dropdown-clearable` and `css/_tooltip.scss` exports `tooltip-portal`. Name the mixin after the key.

Non-emitting helpers (Sass maps or mixins other partials include, such as [`css/_spacing-scale.scss`](../css/_spacing-scale.scss) and the fluid form declarations in [`css/_fluid-shared.scss`](../css/_fluid-shared.scss), which every new fluid variant should reuse) skip the mixin and `exports()` wrapper. `css/_ui-shell-classic.scss` is the one emitting exception: it is gated on `$ccs-theme-switching` instead.

## Conventions

These apply to every hand-authored rule: the `css/_*.scss` partials and the blocks below a `// carbon-components-svelte patch` banner in the vendored tree. `tests/css/conventions.test.ts` scans both. Patch blocks are checked against `KNOWN_PATCH_VIOLATIONS`, an exact per-file count of what predates the check: lower a count when you fix one, never raise it. In-place `// ccs:` edits to upstream rules match the value style of the lines around them, and are checked for literal `.bx--`, hex, repeated classes, and selectors newer than the baseline. Untouched upstream code keeps upstream's style.

Values:

- Sizes: `to-rem(Npx)` or a spacing token. Not Carbon's bare `rem()`, not a raw rem literal. Hairlines (`1px`/`2px` borders, outlines, and offsets) stay in `px`.
- Spacing tokens: `$carbon--spacing-01` … `-13`. Not the `$spacing-0N` aliases.
- Color: Carbon v11 theme tokens (`$layer`, `$field`, `$support-error`, …). Prefer the contextual tokens (`$layer`, `$field`, `$border-subtle`), so a surface follows the `Layer` it sits in. Read a numbered one (`$layer-01`) only where v11 pins the level, and list it in `PINNED` in `tests/css/layer.test.ts`. No hex, and no v10 names (`$ui-01`, `$text-01`): `all.css` no longer declares them, and `tests/css/v11-tokens.test.ts` fails on any that reach the CSS. In `all.css` tokens compile to `var(--cds-*)` strings, so Sass color functions (`mix()`, `lightness()`, `rgba($token, …)`) and unary minus (`-$token`) silently drop the rule or no-op. Negate a token with `calc(-1 * #{$token})`.
- The classic UI Shell header takes the Gray 100 tokens and `color-scheme: dark`, so a panel rendered inside the header is dark with no rules of its own. A panel portalled out of the header loses them. Header tooltips open over the page, so they take the page's inverse colors instead ([`css/_ui-shell-classic.scss`](../css/_ui-shell-classic.scss)).
- Give a `<button>` a `color` when no Carbon rule sets one. The browser's default is pure black or white, picked by the page's color scheme, not a theme token. It is a near miss in most themes (`#000` for `#161616`), so review misses it, and on a dark surface in a light page it fails contrast. HeaderSwitcher's trigger sat outside the rule that colors header actions and rendered black on the classic header at 1.3:1 ([#5120](https://github.com/carbon-design-system/carbon-components-svelte/pull/5120)).
- Type: `type-style("…")`.
- Motion: `$duration--*` with `motion(standard, productive)` and friends, never a literal `ms` or `cubic-bezier()`. Never `transition: all`: list the properties, and leave out `border-color`/`box-shadow`/`outline` when they double as the focus ring so the ring snaps instead of fading. `tests/css/transition-properties.test.ts` checks the compiled sheet, vendored rules included, for a `transition` with `all` or no property. When a new component draws a focus ring, add it to [`FocusRingFixture.svelte`](../e2e/fixtures/FocusRingFixture.svelte): `e2e/focus-ring-transition.test.ts` tabs through it and fails on a ring that fades in.
- `will-change`: only `transform` or `opacity`, the two properties the hint can promote to a compositor layer. Not on an element that is idle most of the time, and not on one whose running animation already promotes it (skeletons).
- A looping (`infinite`) animation animates only `transform` and `opacity`, which the browser runs on the compositor. Any other property, such as `transform-origin` or `background-position`, restyles or repaints every frame on the main thread, for as long as the animation runs: 28 skeleton shimmers cost 367 ms of every 2 s until their keyframes moved to `transform`.
- No `!important`; `conventions.test.ts` rejects it outright. A consumer can only override one with another `!important`. See [Winning the cascade](#winning-the-cascade).
- Focus rings: `@include focus-outline("outline")` / `("invalid")`, not a hand-written `outline`.
- Set one spelling of a box property per rule. `width` and `inline-size` (likewise `top`/`inset-block-start`, `height`/`block-size`) share a cascade slot, so the earlier one is dead; `check:css:overrides` reports it.
- Set the longhand you mean. A shorthand resets what it doesn't name: `border: 0` also sets `border-color` to `currentColor`, and a `transition` on `border-color` then animates it on the first state change. Write `border-width: 0`.
- `min()`, `max()` and `calc()` don't take `max-content` or `min-content`, and the browser drops the whole declaration without a warning. When a value seems to have no effect, read it with `getComputedStyle`: `auto` where you set a length means the declaration was dropped.
- `z-index`: `z("floating")`, `z("dropdown")`, … for anything that floats over the page. A literal `1`/`-1` is fine for stacking inside the component's own box.
- Breakpoints: `@include carbon--breakpoint(md)`, not a literal `min-width`.
- Custom properties: `--cds-*` is reserved for Carbon theme tokens. Properties this library invents are `--ccs-*` (and Sass globals `$ccs-*`). A few older public hooks predate this rule (`--cds-scroll-gradient-color`, `--cds-popover-offset`, `--user-avatar-group-overlap`); do not add more. Before you invent a `--ccs-*` variable for a color, check whether v11 has a token for it (`--cds-status-red`, `--cds-content-switcher-background`); use the token if it does. A hook Carbon v11 itself defines keeps its v11 name (`--cds-link-text-color`, `--cds-grid-gutter`): read it with the theme token or v11's default as the fallback, and list it in `V11_HOOKS` in `tests/css/v11-tokens.test.ts`. Declare it only where v11 re-points it for a scope, such as the inverse link colors on `.bx--toggletip-content`, and list that scope in `HOOK_SCOPES` (and the hook in `REPOINTED_V11_HOOKS` in `tests/css/conventions.test.ts`). Anywhere else, a declaration shadows the value a consumer sets on an ancestor. Mode values derived from it are `--ccs-*`.

Selectors:

- Reference classes through `$prefix` (`.#{$prefix}--breadcrumb`), never a literal `.bx--…`.
- Scope every rule in a variant partial under that variant's wrapper (`.#{$prefix}--time-picker--fluid …`), including "hide by default" rules.
- State: follow the v10 base where one exists (`[data-invalid]`, `--warn` vs `--warning` differ per component upstream). For new components use modifier classes on the wrapper: `--invalid`, `--warning`, `--disabled`, `--readonly`, `--open`.
- When a rule applies only if _none_ of several states hold, have the component emit one marker class (`--neutral`) instead of chaining `:not()`.
- Do not pad specificity (repeated classes, `tag.class`, order-only `:not()`). If the rule you need to beat is in the vendored tree, edit it there. Repetition is tolerated only to preserve an existing cascade during a refactor, with a comment saying what it matches.
- When you add a size rule or a state rule to an element that has the other, compare their specificity. A size modifier with more classes silently beats a state rule, for example centering what a tall layout aligns to the start.
- Hover rules go in **one** `@media (any-hover: hover)` block per partial, at the end of the mixin. Lightning CSS only merges adjacent blocks, and `tests/css/media-query-grouping.test.ts` fails on a second block in a partial or in a vendored patch, outside a short list of older ones. Keep any equal-specificity `:focus` rule after the block, or a hover `outline: none` will erase the ring. Two shapes stay outside the block: a suppressor that lists `X:hover` beside its own `X` to restate the resting style, and any hover rule that competes with a base hover rule the vendored tree leaves unguarded (most of them). Guarding only your half lets the base hover through on touch; guard both or neither.
- Use logical inline properties (`padding-inline-end`, `margin-inline-start`, `border-inline-start`) in new code. Override a side with the spelling the base rule uses: `margin-left: 0` does not undo `margin-inline-start` in RTL. Some older rules are still physical and do not flip yet: the notification color bar, Accordion titles, DataTable cell alignment, sortable header padding and expanded rows, StructuredList header cells, list markers, the ProgressBar fill, flexbox Grid offsets and Bleed.
- Put `left`/`right` through `@include ccs-inset-inline($start, $end)`, which writes `inset-inline-start` and `inset-inline-end`. A side you leave out is `auto`, so a physical offset Carbon's base rule sets on that side stops applying. A value with no logical form gets a `[dir="rtl"]` twin instead. A twin matches any RTL ancestor, so it also matches inside a `dir="ltr"` region of an RTL page, where logical properties have turned back. Write each value in a twin as `ccs-dir($ltr, $rtl)`, which reads the nearest `dir`, or the region keeps its icons on the RTL side over LTR padding. Use `ccs-dir()` only in a twin. In a base rule on a page with no `dir`, both of its fallbacks apply at once, so two transforms cancel. Most pages set no `dir`, and a base `ccs-dir()` would have held every checked Toggle handle at the start ([#5190](https://github.com/carbon-design-system/carbon-components-svelte/pull/5190)). `tests/css/rtl-twins.test.ts` checks every twin, and that `ccs-dir()` appears only inside one. A box shadow's x offset and a `translateX` offset have no logical form: multiply them by `var(--ccs-inline-sign, 1)`, which is `-1` under `dir="rtl"`, as the ButtonSet dividers do. A twin there would outweigh every rule it ties. Flip every rule that sets the same side of an element, in every partial: a physical rule left behind lands on the wrong side in RTL. Check with `e2e/rtl.test.ts`, on a page with no `dir` as well as under `ltr` and `rtl`.
- `start` and `end` alignments of tooltips, Toggletip, OperationalTag, and Popover name inline sides, as in floating-ui, so they swap in RTL. `left`, `right`, and Popover's older names (`top-left`) stay physical. Where JavaScript places the content or picks its placement class, resolve the physical side when it opens with `physicalAlign` or `popoverPlacement` from [`inline-align.js`](../src/utils/inline-align.js), and keep the CSS physical. Where only CSS places it, as for the icon tooltips, add a `[dir="rtl"]` twin. Check with the tooltip rows in `e2e/rtl.test.ts`.
- Code reads left to right in any language. CodeSnippet's code area (`bx--snippet-container`, inline `code`) sets `direction: ltr`, and only the buttons around it flip. Logical properties inside that area resolve against LTR, so a side that follows a button there is physical, with a `[dir="rtl"]` twin (see the multi-line `pre` padding in the code snippet styles).
- A number reads left to right too. A field's text sets `unicode-bidi: plaintext` so it reads in its own direction, but in a right-to-left page Safari places the caret in text with no strong character (`-5`, `3 / 4`, a date) as if it ran right to left, though it draws it correctly: a click before the "-" lands after the "5" ([#5740](https://github.com/carbon-design-system/carbon-components-svelte/issues/5740)). A numeric field runs left to right in its `[dir="rtl"]` twin instead, which turns its logical padding, so keep the padding page-relative: set it through custom properties and place them with `ccs-dir()`, as NumberInput does with `--ccs-number-input-start` and `--ccs-number-input-end`.
- Mirror an icon in RTL when it points forward or back by meaning: previous and next, back, undo, a submenu caret, a link arrow. Add `@include ccs-mirror-rtl` to its rule, and pass the rule's own transform (`ccs-mirror-rtl(rotate(90deg))`) so the two compose. The mixin reads `--ccs-mirror-rtl`, which inherits from the nearest `dir`, so a `dir="ltr"` region turns it off. Leave alone icons with no direction or a fixed one: check marks, media controls, clocks, search, `Launch`, and chevrons that point up or down. Apps mirror their own icons with the `bx--icon--mirror-rtl` class.
- Use `:has()` to style a parent by what it holds, instead of a prop or a marker class the component sets for it. It is right from the first server-rendered paint, where a child that registers with its parent is not. Keep `:has()` arguments short and specific, since the browser re-checks them as the subtree changes. Use classes, combinators and structural pseudo-classes (`:last-child`, `:not(.x)`) in them. Safari 15.4 doesn't re-match a `:has()` keyed on a state (`:checked`, `:focus`, `:disabled`) when the state changes, and mishandles `:is()` or `:where()` inside one. `conventions.test.ts` rejects both. Wrapping the whole `:has()` in `:where()` to keep a rule's specificity is fine.
- Use no selector newer than the browser baseline below, such as `:dir()` (Safari 16.4, Chrome 120) or `:nth-child(… of …)` (Chrome 111). One unknown selector invalidates the whole rule, and `conventions.test.ts` rejects them. Newer _properties_ and at-rules that degrade gracefully (`text-wrap: pretty`, `@container`) are fine. Give a newer value a fallback the baseline reads, as Box does with `100vh` before `100dvh` (Chrome 108).

Naming:

- Component variants are BEM modifiers (`bx--meter--sm`). Sizes use `--xs`/`--sm`/`--md`/`--lg`/`--xl`; a bare number (`--20`) only when the prop itself is a pixel size.
- Token utilities are `bx--{block}-{property}-{step}` (`bx--box-p-5`, `bx--type-mono`). Docs, props and SCSS all use the same Carbon v11 token names (`layer-01` is `$layer-01`). Share spacing scale values through [`css/_spacing-scale.scss`](../css/_spacing-scale.scss).

Document the mixin with SassDoc (`/// @access private`, `/// @group components`) and use `//` for everything else. Use double quotes. When a partial overrides a single vendored component, say in its header why it could not live in the vendored file.

## Winning the cascade

When your rule loses, try these in order:

1. **Stop the competing rule from matching.** If a hover or state rule overrides the state you are styling, exclude that state there (`.#{$prefix}--select:not(.#{$prefix}--select--readonly)`) instead of out-weighing it. The fluid TimePicker's readonly divider works this way.
2. **Tie, then win on order.** Adding the variant wrapper you already scope under (`.#{$prefix}--time-picker--fluid`) often matches the rule you need to beat. Place yours after it in the same partial.
3. **Edit the vendored rule** when that is where the competitor lives.

Count specificity before choosing: `:not(x)`, `:nth-child()`, and `:hover` each count as a class. A positional selector like `> *:nth-child(2):not(:last-child) .x::before` weighs `0,4,1`, though it reads as one class.

A `forced-colors: active` rule competes with every component rule that sets the same property. Before you add one, count the specificity of the state rules it must beat (selected, disabled, hover), then tie and win on order. When you change a state, add its row to `e2e/forced-colors.test.ts`. A forced rule that loses fails with no error.

Not acceptable fixes:

| Don't | Why |
| --- | --- |
| `!important` | Consumers cannot override it. |
| Repeated classes or `tag.class` | Padding; see above. |
| `:where()` to lower the competitor | Lightning CSS duplicates the rule (`downlevel.test.ts`). |
| `var(--ccs-x, #{$token})` to route around the cascade | The precompiled theme sheets compile `$token` to a hex, so this ships a `var()` with a literal fallback, plus a private hook nobody documented. |

The `not-chains` budget targets state chains that a marker class could replace. A structural `:not(:last-child)` can be written `:nth-last-child(n + 2)`: same match, same weight. Do not drop a `:not()` because a combinator already implies it. Removing it lowers that selector's weight against its siblings in the list, and `check:css` reports the resulting cascade flips.

## Where a patch lives

Component-scoped patches sit at the end of the vendored component file itself (for example `css/vendor/carbon-components/scss/components/accordion/_accordion.scss`), below a `// carbon-components-svelte patch` banner. See the [vendored tree's README](../css/vendor/carbon-components/README.md). Above the first banner, `conventions.test.ts` reads only the `// ccs:` lines, so a new rule or mixin placed higher escapes most checks. `// ccs:` marks an in-place edit to an upstream rule, not a new rule. The end of the file is only safe when the patch does not depend on emitting after a _later_ component's equal-specificity rules; patches that must win such source-order ties (and any partial with no single component home) stay as `css/_*.scss` partials instead.

## Registering a partial

A `css/_*.scss` partial ships only once [`css/_carbon-styles.scss`](../css/_carbon-styles.scss) imports it. That manifest is shared by all six theme entry files (`all`, `white`, `g10`, `g80`, `g90`, `g100`), so there is nothing to add to the entries themselves.

Emission order is load-bearing: equal-specificity ties resolve by source order. Slot a partial that extends one Carbon component right after that component's import; everything else is appended to the post-base block. Do not reorder that block: its order is historical but load-bearing, and the known dependencies are listed in its header. If your rule has to come after a specific neighbour to win, add it to that list.

## Guards

| Command | Use |
| --- | --- |
| `bun run check:css --base <ref>` | Compiled-rule cascade diff against a ref (`crassus diff`). Run for any refactor that should not change output. The base is built in a temporary worktree and cached by commit; `--no-cache` rebuilds it. Add `--confirm` to render each flagged flip in Chrome and drop the ones no fixture renders. |
| `bun run check:css:size [--base <ref>]` | How much the branch grows `all.css` and `white.css` (minified and gzipped) against its merge base with the ref (default `origin/master`). Fails over the per-PR limit; see [Size growth](#size-growth). |
| `bun run check:css:compare [--base <ref>]` | Ground truth for a CSS change (`crassus compare`): today's fixtures with the stylesheet at the ref and now, read only where a changed rule can reach. Fails on visible changes and on properties that stop following a `--cds-*` token. `--report <dir>` writes change cards (crops, the winning rule at its `.scss` line, a suggested fix) as `index.html`, `report.md` and `report.json`. Use it to verify a CSS-only change instead of writing a test. |
| `bun run check:css:bisect <from>..<to>` | The commits in a range that changed what the fixtures render (`crassus bisect`). Use it to find which commit of a refactor caused a card. |
| `bun run check:css:overrides` | Declarations that can never win (`crassus dead`), with their `.scss` line. Also runs in CI as `tests/css/overrides.test.ts`. |
| `bun run check:css:tokens` | Which `--cds-*` tokens drive which properties, the unused ones, and colors set as literals or left to the user agent (`crassus tokens`). Evidence, not proof. |
| `bun run check:css:coverage` | Which declarations decide a value the fixtures render (`crassus coverage`), per file and component. Low coverage means a fixture is missing, not that the CSS is dead. |
| `bun run check:css:snapshot <dir>` | Computed styles of every e2e fixture (`crassus capture`), per theme, viewport and forced `:hover`/`:focus`/`:active` state. Add `--base <ref>` to capture a ref in a temporary worktree. |
| `bun run check:css:snapshot:diff <base> <head>` | Compares two captures (`crassus snapshot-diff`), grouped by `property: before -> after`. Prefer `check:css:compare`, which keeps no snapshots. |
| `bun run check:css:usage` | Browser-measured "never wins" worklist (`crassus usage`), written to `.crassus/usage/report.md`. Evidence, not proof. |
| `bun run check:css:doctor` | Checks Chrome, free disk, load and the fixture setup before a long browser run (`crassus doctor`). |

The browser checks read only what a fixture renders as it loads: a popup no page opens is invisible to them. [`date-picker-calendar-states.html`](../e2e/fixtures/date-picker-calendar-states.html) keeps a DatePicker calendar open in each state (range, week, month, quarter and year grids, week numbers, a year-first locale, popups).

Tests in `tests/css/` that budget the compiled sheet, each with the number to lower when you improve it:

| Test | Holds |
| --- | --- |
| `size-budget.test.ts` | A floor under each sheet, so a compile that drops a module fails, and a ceiling on the opt-in `prose.css`. `all.css` and `white.css` growth is limited per PR instead; see [Size growth](#size-growth). |
| `not-chains.test.ts` | Selectors with three or more `:not()`. |
| `media-query-grouping.test.ts` | Partials with more than one `(any-hover: hover)` block. |
| `unrendered-classes.test.ts` | Styled `bx--*` classes nothing in `src/` renders. |
| `conventions.test.ts` | Source rules, with exact baselines for what predates them. |

These numbers are counts, so two branches that each raise 67 to 68 merge cleanly to a wrong 68. After a rebase over a branch that changed one, rebuild and set it to the measured count. Don't add your change on top. A change that needs a higher number raises it with a comment beside it that gives the reason. A new component's hover rules need no number: they go in its partial's one block.

Compile through `compileEntry()` from `tests/css/compile.ts`, not `compileAsync` directly. It caches per source hash so a dozen workers do not each compile the same sheet. A PR that touches `css/**` also gets two jobs. `css-size` runs `check:css:size` and fails over the limit in [Size growth](#size-growth). `css-cascade` shows the rule delta against the base branch in its summary and annotates each cascade flip at its `.scss` line; it is informational and never blocks.

These come from [crassus](https://github.com/metonym/crassus), configured in `crassus.config.ts`. `check:css` and `check:css:overrides` compile `css/all.scss` and `css/white.scss` with a source map; `dead --fix` also proves its edits against the other themes. The browser checks build the e2e fixtures statically into `.crassus/fixtures` and load each page in `white` and `g100` at 320, 1280 and 1600 px wide, so every breakpoint rule applies somewhere. Narrow a run with `--only <fixture>`, `--themes white --viewport 1280x900` or `--no-states`. They use Playwright's `chrome-headless-shell` when it's installed and half the cores, dropping to one tab while the machine is busy. `--base` builds only `css/` (the config's `inputs`) at that ref and caches each build by that tree, so running it again, or against another commit with the same `css/`, takes under a second. `crassus --help` lists the options; `--format json` gives the same report as data.

For an intended visual change, `crassus approve <id> --report <dir>` records its card in `crassus.approved.json`; `check:css:compare` then fails only on visible cards that file lacks. `crassus explain <id>`, `repro <id>`, `verify <id>` and `reduce <id>` (the fewest declaration edits that make the card) take the same `--report <dir>`.

## Size growth

One PR may grow `all.css` or `white.css` by up to 25 kB minified and 3 kB gzipped, measured against its merge base. The biggest feature PR so far, the CSS Grid module, adds 18.7 kB and 2.1 kB. Undoing one pruning commit (the legacy Carbon selectors) adds 34.1 kB and 3.3 kB, and a re-synced vendored file far more. There is no fixed ceiling, so the limit does not fill up as features land.

When a failure is a bulk regression, fix it. When the growth is intended, add a `CSS-Size-Growth` trailer to a commit message in the PR. Give the new limit for each sheet and, after a semicolon, the reason:

```
CSS-Size-Growth: 6 kB gzip, 40 kB min; adds the v11 chart styles to all.css
```

The failing run prints a trailer with the measured amounts. The trailer applies only to the commits between the merge base and the branch head, so it needs no clean-up after merge. `git log --grep CSS-Size-Growth` lists every PR that used one. A trailer with no amount or no reason fails the check.

## What belongs in tests/css

`tests/css/` holds checks that apply to the whole sheet: a rule about how every partial is written or how the compiled output is shaped. A fix or feature that changes one component's CSS does not get a test there. Confirm it with `check:css:compare` (approve the intended cards) or the Playwright computed-style recipe below.

| Do | Why |
| --- | --- |
| Add a test when you introduce a rule every partial must follow (no selector newer than the baseline, named transitions, budgeted `:not()` chains) | Nobody can check a whole-sheet property by eye, and a vendored re-sync can break it anywhere. |
| Extend an existing invariant (`conventions`, `overrides`, `unrendered-*`) before writing a new file | One scan over the sheet is cheaper than another compile-and-find. |
| Cover forced-colors and `prefers-contrast` fixes with a row in `e2e/forced-colors.test.ts`, not here | Chromium reports forced values from `getComputedStyle`, so the row checks what the user sees, hover and focus cascades included. One fixture page keeps it to a few seconds. |
| Don't assert that a selector carries the declaration you just added | It fails only if someone deletes that line, breaks on harmless selector refactors, and says nothing about whether the rule wins the cascade (`overrides.test.ts` checks that for every rule). |
| Don't raise a size limit to fit a feature | `css-size` limits each PR's growth. A PR that needs more says why in a `CSS-Size-Growth` trailer, which reviewers see. Raise `prose.css`'s ceiling only with the same kind of reason. |

When `check:css:overrides` reports a pair, work out which of the two values is the intended one before deleting anything. The checker proves the earlier declaration never wins; it does not know whether the later one is right. Deleting the flagged half of a `right: $carbon--spacing-03` / `right: auto` pair is how the fluid `CopyInput` button lost its offset.

Delete a selector family only after confirming no component in `src/` renders the class, including classes built from interpolated strings. Then add its pattern to `tests/css/unrendered-selectors.test.ts` so a vendored re-sync cannot bring it back, and drop its class from `KNOWN_UNRENDERED` in `tests/css/unrendered-classes.test.ts`.

jsdom does not resolve `::before`/`::after` or `:hover` cascades. To confirm one, load the built `css/all.css` into Playwright with `page.setContent(...)` and a minimal copy of the component markup, `page.hover()` the trigger, and read `getComputedStyle(el, "::before")`. Record the values before your change and compare them after.

## Rebuild

**After editing any `.scss` under `css/`, you must rebuild CSS locally:**

```sh
bun build:css
# or, while iterating:
bun build:css:watch
```

The default build compiles only `css/all.scss` (docs, e2e, and `Theme` switching). Static sheets (`white`, `g10`, `g80`, `g90`, `g100`) are produced by `bun build:css:themes`, which release uses so the npm package still ships every entry.

The compiled `css/*.css` are **not** committed (they are gitignored) — but they are still required at runtime, so without this step your local docs site and e2e tests will use stale (or missing) styles. `bun setup` runs `build:css` once on a fresh clone, and CI/release run it on demand; neither helps an in-progress local edit.

This compiles Sass (compressed) and writes `css/*.css` plus `css/css.d.ts`. Lightning CSS then adds vendor prefixes for the supported browsers and minifies, locally as in CI, so local pages and e2e runs get the CSS that ships. Set `BUILD_CSS_MINIFY=0` for readable output. Commit only the `.scss` source — never the generated `*.css`. The small `css/css.d.ts` (module declarations) **is** committed, so type-checks resolve the CSS imports without a build; commit it too if adding or removing a theme entry changes it.

The prebundled CSS and the component scripts target Chrome and Edge 105, Firefox 121 and Safari 15.4 (macOS and iOS), the first versions with `:has()`, pinned in [`scripts/lib/css-targets.ts`](../scripts/lib/css-targets.ts) ([#5288](https://github.com/carbon-design-system/carbon-components-svelte/issues/5288)). The versions move only in a minor release. Svelte 5 itself supports older browsers (Firefox 83, Safari 14); this library does not. Scripts use ES2021 syntax (class static blocks need Safari 16.4) and the ES2022 library (`tsconfig.js-check.json`). Feature-detect anything newer, such as `Intl.Segmenter` (Firefox 125). Author SCSS to the baseline; see [Conventions](#conventions).

