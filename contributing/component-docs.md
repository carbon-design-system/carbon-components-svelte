# Component documentation

This guide covers the component pages of the docs site: when to update them, where they live, how to write their examples and prose, and the new component checklist.

Update documentation when the change is user-facing:

- New component: add a new page
- New prop, event, or slot: document usage (JSDoc covers the API table; add an example if non-obvious)
- New feature or variant: add or extend an example section
- Notable behavioral change: update existing prose/examples so they stay accurate

Skip doc updates for internal refactors with no API or behavior change.

Ship docs as their own commit (see [What each commit holds](../CONTRIBUTING.md#what-each-commit-holds)).
Title a new-example commit after the example's exact heading:
`docs(slider): add "Select on focus" example`.

## Where docs live

| Path | Purpose |
| --- | --- |
| `docs/src/pages/components/{Component}.md` | Main component page (for example `Button.md`): prose + examples |
| `docs/src/pages/framed/{Component}/{Example}.svelte` | Interactive demos referenced by `<FileSource>` |

Name a page `.md`. The site compiles only `.svelte` and `.md` pages, so a page with another extension builds with no route, and the sidebar links to a 404. Drafts from before the move to `.md` use `.svx`: rename the page when you revive one.

The router picks up new pages under `docs/src/pages` automatically. The docs config and scripts read the extension from `PAGE_EXTENSION` in [`docs/scripts/constants.ts`](../docs/scripts/constants.ts), so change it there. [`docs/scripts/index-docs.ts`](../docs/scripts/index-docs.ts) indexes each page and its `##` headings for search. The sidebar is built from [`docs/src/component-categories.ts`](../docs/src/component-categories.ts): add new pages to a category there, or they land under "Other". Record the first release in [`docs/src/component-since-versions.ts`](../docs/src/component-since-versions.ts) for the "new" badge and the component index.

Prose conventions: see [Prose and inline code](#prose-and-inline-code) and [Markdown page gotchas](#markdown-page-gotchas).

Preview locally with `cd docs && bun dev`.

## Example conventions

Before adding an example, read the component's `.md` and follow its order, grouping, and voice. Reference pages: [`Button.md`](../docs/src/pages/components/Button.md), [`ComboBox.md`](../docs/src/pages/components/ComboBox.md).

Page structure:

1. Frontmatter block at the very top: a `description:` field, plus `components:` when the page renders an API table or imports components in a `<script>`. Add `keywords:` for other words readers search for the component by, such as `["chip"]` for Tag or `["dark mode"]` for Theme.
2. Optional `<script>` imports (components + icons used inline).
3. `## Basic` first, then one `## Section title` per variant/feature, each with a short description then the demo.

Frontmatter description:

The lead sentence lives in the frontmatter `description:` field, not in body prose. It renders in the page hero.

- 1–2 plain sentences, ~180 characters max.
- Describe what the component is _for_, not _how it works_. No implementation details ("resize observer", "forwards mouse events", "keyed for performance").
- Renders as plain text: no inline `code` or `[links]`.
- The body must start with a `##` heading. The docs build fails on a leading body paragraph ([`require-leading-heading.ts`](../docs/scripts/require-leading-heading.ts)). When lifting an old intro, fold any trailing sentences or links into the `## Basic` prose.

```svelte
---
components: ["Dropdown", "DropdownSkeleton", "FluidDropdownSkeleton"]
description: Dropdowns provide a select input with a dropdown menu, with multiple states, sizes, and customization options.
---
```

Headings and grouping:

- The first, plainest example is `## Basic` — never `## Default`.
- Keep headings concise. The page title already names the component, so drop the repeated component-noun prefix (`Header with app switcher` → `App switcher`) and trailing `state` / `variant` / `size` (`Invalid state` → `Invalid`, `Light variant` → `Light`, `Small size` → `Small`).
- Group related examples under a `## Group` heading with `###` children when several share an axis: `Sizes`, `States` (invalid / warning / disabled / read-only), `Fluid`, `Variants`, `Skeleton`, `Selectable`, `Filterable`, `Low contrast`, and the like. Prefer this over a long flat list of `##` headings. Lead each group with its simplest member using a descriptive label (never `Default`); the group's base example can sit directly under the `## Group` heading. See [`TextInput.md`](../docs/src/pages/components/TextInput.md) (Sizes / States / Fluid), [`Tag.md`](../docs/src/pages/components/Tag.md) (Filterable / Selectable), and [`TreeView.md`](../docs/src/pages/components/TreeView.md).
- Name variant families with a `Base (qualifier)` form: `Fluid (invalid)`, `Icon-only (large)`.

Renaming headings (anchors):

Heading slugs are GitHub-style ([rehype-slug](https://github.com/rehypejs/rehype-slug)): lowercase, spaces to `-`, parentheses and punctuation stripped (`Fluid variant (invalid)` → `fluid-invalid`). When you rename a heading that is a link target:

- Fix in-page links: `grep -nE '\(#' <file>.md`
- Fix cross-page links: `grep -rn '<Component>#<old-anchor>' docs/src/pages`
- To keep an anchor while grouping, demote the heading to `###` with its text unchanged — the slug is preserved. See `#selectable` / `#radio-group` in [`ContextMenu.md`](../docs/src/pages/components/ContextMenu.md) and `Portal#custom-target`.

Description language: lead with an imperative instruction when the section introduces a prop to set. Switch to a declarative sentence only to state resulting behavior, not a new action. See [Writing style](#writing-style) for Carbon content rules.

- "Set `kind="secondary"` for secondary actions."
- "Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers."
- "Sortable columns support three directions: none, ascending, and descending." (declarative: describes behavior, not an action to take)

Recurring section types should reuse the same template across every component page instead of drifting into per-page variants:

- Sizes: "Set `size` to control {noun} height. The default is `{value}`."
- States: "Reflect validation and interaction states."
- Disabled: "Set `disabled` to `true` to prevent {user }interaction."
- Skeleton: "Show a loading state with `{Component}Skeleton`." (or "Set `skeleton` to show a loading state." when there's no separate skeleton component)

Typical section order (follow sibling sections on that page):

1. `## Basic`
2. Core variants grouped (kinds, sizes)
3. Feature sections (slots, filtering, typeahead, portal, etc.)
4. Layout options (direction, layering with `Layer`)
5. Validation states (`invalid`, `warn`)
6. Interaction states (`disabled`, `readonly`)
7. Skeleton (if applicable)
8. Advanced / performance (virtualization, async)
9. Programmatic or reactive behavior last

Insert new sections in the logical group, and nest the variants above under `## Group` + `###` children (see Headings and grouping). Do not append every example to the end if it belongs with related variants. Reactive / `bind:`-driven examples belong high up near the basics; loading / skeleton examples go last.

Inline vs framed:

- Inline: simple, static demos directly in the `.md` file
- `<FileSource src="/framed/Component/Example" />`: reactive state, `bind:this`, events, async behavior, or demos too large for inline. Add the Svelte file under `docs/src/pages/framed/{Component}/` (PascalCase name, for example `ReactiveComboBox.svelte`)

Use a framed example whenever the demo contains script logic (state, handlers, async work). The full source shows in the docs, so keep it readable:

- Do not add JSDoc to framed examples. They are usage demos, not the public API. Save typed JSDoc for the components under `src/`.
- Add short, concise, high-value code comments only where they earn their place, such as flagging that demo code is not production guidance: `// For demo purposes only: NEVER hardcode secrets in production.` Skip comments that restate the code.
- Simulate API or async behavior with `await new Promise((resolve) => setTimeout(resolve, 300))` rather than wiring up a real network call. See [`CopyInputAsync.svelte`](../docs/src/pages/framed/CopyInput/CopyInputAsync.svelte).
- Wrap code that only works around the docs site itself (such as its router intercepting `history`) in `// docs-only:start` and `// docs-only:end` (or `<!-- docs-only:start -->` / `<!-- docs-only:end -->` in markup). The code still runs in the frame but is stripped from the displayed source and the generated Markdown docs. See [`TabsQueryString.svelte`](../docs/src/pages/framed/Tabs/TabsQueryString.svelte).

Other patterns:

- No admonitions. Fold accessibility notes and non-obvious caveats into the relevant example's prose. Do not use `> [!NOTE]` / `> [!WARNING]` / `> [!TIP]` / `> [!CAUTION]` blocks.
- Keyboard keys in prose: use `<DocKbd label="Enter" />` for named keys (`Enter`, `Escape`, `Shift`, `Ctrl`, `Space`, etc.). The docs build auto-imports `DocKbd`; do not add a manual import. Do not use backticks (`Escape`), raw `<kbd>`, or bold (`**Enter**`). For combinations, use one component per key: `<DocKbd label="⌘" />+<DocKbd label="C" />`. Keep collective phrases as plain text ("arrow keys", "modifier keys", "keyboard navigation"). Prop values and UI copy inside component examples are out of scope (e.g. `placeholder="Enter user name..."`, `shortcutText="⌘C"`).
- Cross-links to related components: `[Modal](/components/Modal#modal-with-dropdowns)`
- Use realistic, enterprise-flavored mock data instead of generic placeholders. Avoid `Tab label 1` / `Option 2` / `Item 3`, fruit or frontend-framework lists (Apple/Banana/Cherry, Angular/React/Vue), `foo`/`bar`, and lorem ipsum. Use something concrete instead, like a deployment region, an account plan tier, a service name, an incident summary, or a workspace setting. Reuse the same sample data shapes as neighboring examples on that page, and check whether an existing theme from a sibling section already fits before inventing a new one.
  - Exception: pure layout/mechanics demos (`Stack`, `Grid`, `Box`, `AspectRatio`, breakpoint/gap/offset demos) where the label is the thing being demonstrated, such as a prop value, a breakpoint name, or an ordinal position. Abstract content (`Item 1`, `16:9`, `Offset 3`) is correct there. Forcing a business narrative onto it only obscures the mechanic. Don't rename a label that documents its own prop value (`direction="top" tooltipText="Top"`).
  - When a long string is needed to demonstrate overflow or truncation, make the content itself realistic (a file path, a log line, an error message) instead of padding a short phrase with filler.
- Don't hardcode layout styles in examples: no `style="margin-…"`, `max-width` wrappers, or `display: flex` / `grid` divs with a `gap`, and no `style` on a component to space it. Compose with library components instead, so the example shows how to build the layout with the library:
  - [`Stack`](../docs/src/pages/framed/Dropdown/MultipleDropdown.svelte) for stacking and gaps (`gap`, `orientation="horizontal"`).
  - [`Box`](../docs/src/pages/components/Box.md) for widths, margins, padding and borders (`maxWidth`, `marginTop`, `padding`).
  - The component's own props when it has them, such as `noMargin` or `fullWidth`.

  Reserve inline styles for what these can't express, such as setting a CSS custom property the example is about. Before committing, run `grep -n 'style=' <file>.md` on the lines you added.
- Add `data-outline` to an element when an outline makes the demo clearer, for example marking a right-click target in a context menu. The framed module provides the global style; see `<p data-outline …>` in [`ContextMenuTarget.svelte`](../docs/src/pages/framed/ContextMenu/ContextMenuTarget.svelte).
- Write guidance on a page as a table, such as `| Do | Why |`, not a bulleted list. A short list inside a sentence is fine.
- Don't hardcode an `id` that another example on the page also uses. The examples share one document, so a label toggles, and scrolls to, the other example's control.
- Use Carbon icons from `carbon-icons-svelte` in examples, not emoji, except in an emoji picker or reactions. Typographic symbols such as ⌘ are fine.

## Writing style

Follow [Carbon's writing style](https://carbondesignsystem.com/guidelines/content/writing-style/): direct, concise, present tense. Section descriptions explain what a prop does and when to use it, not what the component "allows."

## Prose and inline code

Inline code in `.md` prose is styled as Carbon code tokens. Keep backticks sparse so section intros stay readable.

**Split of responsibilities:**

- JSDoc + auto-generated API tables = exhaustive identifier reference
- `.md` prose = readable explanation; examples = copy-paste usage

**Backtick when essential** (one primary target per paragraph):

- The prop/API being configured in that section
- Literal values the reader copies (`true`, `"compact"`)
- Methods/utilities (`TreeView.expandAll()`)
- Svelte/HTML tokens (`let:node`, `bind:checked`, `role="treeitem"`)

**Use plain language instead:**

- Data shape in words ("unique id and display text") rather than listing `id`, `text`, `disabled` in one sentence
- Drop filler: "the prop", "the method" (prefer "Set `activeId`" not "Set the `activeId` prop")
- Cross-link sibling sections by name instead of inline prop lists

**Do not edit in prose-only passes:**

- Live Svelte examples, `<FileSource />`, fenced code blocks, reference tables (events/gestures/slot vars)

## Markdown page gotchas

Docs pages are `.md` files, but not plain Markdown: the prose is compiled as Svelte, next to `<script>` blocks and components. `bun fmt` skips them; don't let an editor's Markdown formatter rewrite them either. **Bare `{ ... }` in prose is parsed as JavaScript**, not displayed text.

| Bad (runtime error) | Good |
| --- | --- |
| `` `event.detail` as { key, direction } `` | `` `event.detail` shaped like `{ key, direction }` `` |
| `receives (a, b, { key, ascending })` | `` receives `(a, b, { key, ascending })` `` |

Always wrap object literals and expressions in backticks, or rephrase without braces. See [`DataTable.md`](../docs/src/pages/components/DataTable.md) sort section for a real incident.

**Don't start a wrapped prose line with a component tag.** The page compiler ends the paragraph at a line that opens with a tag such as `<DocKbd>`, and the rest loses Markdown parsing, so its backticks render literally. Keep the preceding word on the tag's line:

```md
<!-- Bad -->
Tab to the chevron, then press
<DocKbd label="Enter" /> to toggle `expanded`.

<!-- Good -->
Tab to the chevron, then
press <DocKbd label="Enter" /> to toggle `expanded`.
```

| Avoid | Prefer |
| --- | --- |
| Trivializers: "easy", "easily", "makes it easier to", "for performance reasons" | State the behavior directly |
| Latin abbreviations: `e.g.`, `i.e.` | "for example", "that is" (or rephrase without) |
| Indirect phrasing: "allows you to", "allowing you to", "allows for" | Direct imperative: "Set `…` to …", "Use `…` to …" |
| Filler tails that restate the obvious: "This provides more visual emphasis.", "This prevents user interaction." | Cut unless it adds when-to-use guidance |
| Passive or future tense in intros | Present tense, active voice |
| Varied `hideLabel` / `hideLegend` wording | Standard boilerplate (below) |
| Listing every prop in backticks in one intro sentence | Plain-language data shape; one configuring prop backtick per paragraph |
| `` `selectedIds` tracks a single id` `` (implementation narration) | "Only one node is selected at a time" |
| Prop laundry lists in intros | Links to sibling sections ([TreeView Basic](../docs/src/pages/components/TreeView.md) pattern) |

Standard boilerplate for hidden labels (copy verbatim):

> Hide the label visually by setting `hideLabel` to `true`. The label remains available to screen readers.

Use `hideLegend` analogously for legend-hiding props.

Before / after examples:

```
# Before
Create a basic tree view using the `nodes` prop. Each node requires a unique `id` and `text`, with optional properties for `disabled`, `icon`, and child `nodes`.

# After
Create a basic tree view using the `nodes` prop. Each node needs a unique id and display text; icons, disabled state, and nested children are optional.
```

```
# Before
Set the initial active node using the `activeId` prop.

# After
Set the initial active node using `activeId`.
```

```
# Before
Set openOnClear to true to allow users to immediately see all available items.

# After
Set `openOnClear` to `true` to reopen the dropdown menu after clearing the selection.
This lets users immediately browse all available items without clicking the input again.
```

```
# Before
For async (e.g., server-side) filtering, bind to value…

# After
For async (for example, server-side) filtering, bind to `value`…
```

```
# Before
Virtualization allows you to render large lists efficiently for performance reasons.

# After
Virtualization renders only the items currently visible in the viewport, improving performance for large lists.
```

```
# Before
The menu closes from the trigger, the `Escape` key, or an outside click.

# After
The menu closes from the trigger, <DocKbd label="Escape" />, or an outside click.
```

## Docs site performance

The docs site defers work a page doesn't need yet. Keep to these when changing pages, examples or the site's components:

| Do | Why |
| --- | --- |
| Expect a page's live examples and its API section to mount as they near the viewport or once the browser is idle, not on load. | Building them held up the first render. A script or test that reads them must scroll to them or wait for them. |
| In an inline example, animate with CSS, or start a JavaScript loop (a timer, `requestAnimationFrame`) only on a reader's action. | An inline example's CSS animations pause while it's off screen. A JavaScript loop doesn't, and runs for as long as the tab is open, since examples mount once the browser is idle. |
| When changing CodeSnippet's multi-line styles (row height, padding, row limits), update [`code-view-height.ts`](../docs/src/code-view-height.ts). | The docs reserve that height before a code view renders. A mismatch moves the page in Safari, which doesn't anchor the scroll. `e2e/code-view-height.test.ts` fails on it. |
| Measure docs performance on a production build: `cd docs && bun run build`, then `bun run preview`. | The dev server is slower and skips the build's caches, so its timings mislead. |
| Check a scroll or lazy-loading change in WebKit too. | Safari has no scroll anchoring and no `requestIdleCallback`, so layout shifts and idle timing that Chromium hides show there. |
| In content that renders lazily, import what it renders statically, or reserve its height. | Content that renders after the page has scrolled to a heading grows above it and moves the page in Safari: the API section's code views moved a deep link 1,735 px. |
| Load a third-party script from [`ibm-scripts.ts`](../docs/src/ibm-scripts.ts), once the page has loaded and the browser is idle, not in `<svelte:head>`. Keep IBM's legal footer as markup in [`IbmFooter.svelte`](../docs/src/components/IbmFooter.svelte). | IBM's footer and analytics pulled in about 90 files; loaded with the page, they delayed DataTable's first heading by 337 ms. The footer's web components were 64 of those requests, for five links. |

## New component checklist

1. Export from `src/index.js`
2. JSDoc all public API → `bun build:docs`
3. Create `docs/src/pages/components/{Component}.md` modeled on a similar existing component: a frontmatter `description:`, then `## Basic` first (see [Example conventions](#example-conventions) for structure and grouping). Follow the prose conventions in [Prose and inline code](#prose-and-inline-code).
4. Add framed examples only where interactivity requires them
5. Add the page to a category in `docs/src/component-categories.ts` and its first version to `docs/src/component-since-versions.ts`
6. Preview with `cd docs && bun dev`
7. Add a catalog thumbnail at `thumbnails/{component-name}.svg` and its `carbon.yml` entry. CI runs `bun run thumbnails catalog`, which fails when either is missing. See [`thumbnails/README.md`](../thumbnails/README.md) for the design principles and recipe
8. Add an aria-forwarding case in `tests/aria-forwarding/cases/`, or an exemption with the reason. `tests/aria-forwarding/coverage.test.ts` fails for an interactive component that has neither. The coverage test reads the raw source, comments included, so write a tag name in a comment without its angle bracket (fieldset, not `<fieldset>`), or a component that renders none reads as interactive

## Reviving an old draft

A draft branch from before a rule landed passes its own tests and fails CI on master. Rebase it (see [Keep your branch current](../CONTRIBUTING.md#keep-your-branch-current)), work through the [New component checklist](#new-component-checklist), whose since version (step 5) and aria-forwarding case (step 8) old drafts often lack, then check what else master requires:

| Master requires | See |
| --- | --- |
| An `id` from `useId`, a parent's `createIdScope`, and a compound component in `tests/IdScope/families.ts` | [Code style](code-style.md), [Stable ids](../COMPONENT_GUIDELINES.md#server-rendering-and-layout-shift) |
| Announcements through `announce()`, not a live region of its own | [Announcements and contrast](../COMPONENT_GUIDELINES.md#announcements-and-contrast) |
| Every string a prop, listed in `i18n/strings.json` | [API](../COMPONENT_GUIDELINES.md#api), [Checks](checks.md) |
| A docs page named `.md`, not `.svx` | [Where docs live](#where-docs-live) |
| Carbon v11 tokens (`$layer`, `$text-primary`), not `$ui-01` | [Conventions](styles.md#conventions) |
| A [collection prop contract](testing.md#what-to-test) case for each array prop | `tests/collection-prop-contract/cases.ts` |
| An `e2e/ssr-layout.test.ts` case, a `*.hydrate.test.ts` and an `e2e/a11y-<component>.test.ts` | [Server rendering and layout shift](../COMPONENT_GUIDELINES.md#server-rendering-and-layout-shift), [Testing](../COMPONENT_GUIDELINES.md#testing) |

Run the type checks in [Checks](checks.md) before you push: several revived PRs passed their unit tests locally and failed one of them in CI.

