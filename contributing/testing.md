# Testing

This guide covers the unit tests in `tests/`, including the server rendering, hydration and Svelte 3 and 4 tests, and the E2E tests in `e2e/`.

## Unit tests

Unit tests live in `tests/` and use `@testing-library/svelte`. `bun run test` runs them with `bun test`; the Svelte 3 and 4 harnesses run the same files on those versions. See [Checks](checks.md) for scoped runs.

### How `bun run test` runs them

`bun run test` is `bun test --isolate=modules --parallel=<n>`, with [as many workers as the machine has room for](checks.md), which loads each file's modules afresh but keeps one global object per worker, with the options in the `[test]` section of [`bunfig.toml`](../bunfig.toml): the files under `tests/`, jsdom, and the preloads `svelte-bun/register`, [`tests/bun/globals.ts`](../tests/bun/globals.ts) and [`tests/setup-tests.ts`](../tests/setup-tests.ts). svelte-bun reads the async fixtures' compiler option from the `[svelte-bun]` overrides in the same file, and keeps compiled components in `~/.cache/svelte-bun`, which every checkout shares. The Svelte 3 and 4 harnesses preload the same, with a cache of their own. svelte-bun prints each Svelte warning once per run, and on Svelte 3 and 4 drops the a11y warnings Svelte 5 skips on an element with a spread, such as `{...$$restProps}`. Each file gets its own modules, and [svelte-bun](https://github.com/metonym/svelte-bun) compiles its components for its environment:

| The file | Compiled |
| --- | --- |
| Runs in jsdom | For the client, and `svelte` resolves to its browser build |
| Starts with `// @vitest-environment node`, as `*.ssr.test.ts`, `*.hydrate.test.ts` and the pure-logic tests do | For the server |
| Renders a `*.async.svelte5.test.svelte` fixture | That fixture with `experimental.async`, which puts the whole file in async mode |

`bun run test` also keeps each file's duration in `node_modules/.cache/bun-test/timings.json`, so the next run starts the slowest files first. CI runs `bun run test:ci`, which shards by the durations its last master run measured instead.

Arguments pick files by path (see [Checks](checks.md)). Other flags reach `bun test`: a later `--parallel=2` wins over the script's, and `--watch`, `--shard`, `--timings` and `--only-failures` work as `bun test` documents them.

Tests use Vitest's globals and `// @vitest-environment` pragmas. Where `bun test` differs from Vitest:

| Do | Why |
| --- | --- |
| Skip with `it.skipIf(condition)`, and use the global `onTestFinished` | `bun test` passes no test context. A callback that declares a parameter is read as taking `done`, and times out |
| Give every `it.each` row as many values as the callback has parameters, `undefined` included | A callback with more parameters than its row has values is read as taking `done` too |
| Pass a function of your own to a hook: `afterEach(() => { vi.restoreAllMocks(); })` | Bun's `vi.restoreAllMocks` takes two parameters, so `afterEach(vi.restoreAllMocks)` waits for `done` |
| Give a slow test its own timeout, `it(name, fn, 20_000)` | `bun test` ignores the options of a `describe` |
| Hold a promise the test must see pending until the test resolves it | Once a test has awaited, `vi.advanceTimersByTime` runs the microtasks already queued, so an already-resolved load lands during the call |
| Absorb a consumer's throw with [`absorbUnhandledRejection`](../tests/utils/absorb-unhandled-rejection.ts), not a `process` listener of your own | The helper listens for `unhandledRejection` and `uncaughtException` while its trap is open, and rethrows any throw it doesn't match when disposed, so an unrelated error still fails the test. `bun test` calls those listeners because bunfig sets `globals = "vitest"` |
| Don't count on the order of a scope's `afterEach` hooks | `bun test` runs them in the order they were declared, so testing-library's cleanup, registered on import, runs before a file's own |
| Pass `skipIf` and `runIf` a boolean, and cast a stub of a class or an overloaded method to the spied type | `bun:test` types them strictly. [`tests/bun/globals.ts`](../tests/bun/globals.ts) loosens only `toBe`, `toEqual` and `toContain`, which take any value |

### Layout

```
tests/
  ComponentName/
    ComponentName.test.ts              # assertions
    ComponentName.test.svelte          # default fixture
    ComponentName.custom.test.svelte   # variant fixtures as needed
    helpers.ts                         # helpers shared by this folder's tests
  utils/
    get-form.ts                        # helpers shared across components
```

Mirror `src/` component folders. Put complex setups in `*.test.svelte`, not inline in the `.ts` file.

A helper used by one test file stays in that file. Once a second file in the same folder needs it, move it to that folder's `helpers.ts`. Once a second component needs it, move it to `tests/utils/` as a kebab-case file with a named `function` export.

### Imports

In `.test.svelte` fixtures, import the component under test directly, not from the barrel:

```svelte
<script lang="ts">
  import ComboBox from "carbon-components-svelte/ComboBox/ComboBox.svelte";
</script>
```

Avoid `import { ComboBox } from "carbon-components-svelte"` in fixtures. Direct paths skip transforming the entire [`src/index.js`](../src/index.js) barrel and are faster to compile. The `paths` in [`tsconfig.json`](../tsconfig.json) resolve `carbon-components-svelte` to `src/`.

In `.test.ts` files, import types from the direct path and render via the fixture:

```ts
import type ComboBoxComponent from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import ComboBox from "./ComboBox.test.svelte";
```

Import shared utilities (for example exported helpers) from the component file or [`src/utils/`](../src/utils/) as appropriate.

### Style

- Name a case for the behavior it guards. A comment in a test explains setup that isn't obvious, not the assertion or the bug that prompted it (see [Comments](code-style.md)). A link to the issue it guards is fine.
- Write cases with `it(...)`, not `test(...)`. `describe`, `it`, `expect`, `vi`, `assert`, and `expectTypeOf` are globals; do not import them from `bun:test`.
- Start a test file that never touches the DOM (pure utils, CSS compile checks, scripts) with `// @vitest-environment node`. Creating a jsdom environment is the largest fixed cost per file, and setup skips the DOM stubs when there is no `document`. Leave the pragma off if the file needs `Element`, `KeyboardEvent`, `localStorage`, or a rendered component, even indirectly.
- Keep imports, `vi.mock` paths, and `page.goto` URLs as string literals. CI picks tests by reading them with bivium, and a computed path makes the test run on every pull request.
- A test that reads files from disk (`node:fs`) must list them in a `// @depends-on <glob> [glob…]` comment, for example `// @depends-on css/**`. Without it the test runs on every pull request, and `bivium check` in `static-checks` fails. `bunx bivium check` lists each unreadable file with a fix. A test that makes one case per file it reads, as the layout sweep does per fixture page, uses `// @depends-on-each <glob>` and runs only the cases bivium lists for it, which [`biviumCases`](../e2e/helpers/bivium-cases.ts) reads, or every case without a list. A sweep of the public components takes its list from [`sweptComponents`](../tests/utils/public-components.ts).
- A file that only reads other files as text, not what they import, lists them in `// @reads <glob>` instead, so a change to their imports does not select it. A file that reads only what its caller already reaches, such as `e2e/helpers/host.ts` reading the fixture entry of the URL a test opens, is listed in `hermetic` in `bivium.config.ts` instead, so one fixture change doesn't select every E2E test. A file whose `import.meta.glob` is a lookup table, with each caller naming the entry it loads, marks it `// @glob-registry` (`e2e/fixtures/host.ts`). Keep `goto(` out of e2e comments: the selector reads it as a navigation.
- A `@depends-on`, `@reads` or `import.meta.glob` glob must reach files the selector reads. One that matches nothing, or files it ignores (`docs/**`), fails `bivium check`, since a change to them would never select the file. List an intended one under `deadGlobs` in `bivium.config.ts`, with the reason.
- A test that imports a file under `docs/` needs that file listed in three places, or CI never runs the test when the file changes: the `paths` of both triggers and the matching `unit` or `e2e` filter in [`checks.yml`](../.github/workflows/checks.yml), and `roots` in [`bivium.config.ts`](../bivium.config.ts). bivium ignores the rest of `docs/**`.
- Narrow types with an assertion, not a cast. Write `assert(input instanceof HTMLInputElement)` instead of `as HTMLInputElement`. The global `assert` fails the test with a clear message when the element is wrong, and TypeScript narrows the variable after it. Use `assert(el)` for a nullable lookup. Do not use `expect.assert` or non-null `!`.
- Skip the narrowing when a jest-dom matcher does the job. `expect(input).toHaveValue("a")`, `toBeChecked()`, and `toHaveFocus()` accept any element, so reading `.value` or `.checked` through a cast is rarely needed.
- Type `querySelector` through its generic: `container.querySelector<HTMLInputElement>("input")`, then `assert(input)`.
- Reserve `as unknown as X` for partial mocks of browser objects (`DOMRect`, `ResizeObserver`, a calendar `Instance`). Wrap a repeated one in a typed helper, as [`calendar-instance.ts`](../tests/DatePicker/calendar-instance.ts) does.
- Spy on an instance, not a prototype. The config sets `clearMocks`, which resets call counts between tests but does not restore originals, so `vi.spyOn(HTMLInputElement.prototype, "select")` stays installed for the rest of the file. Narrow the element and spy on it, or call `mockRestore()` when a prototype or global spy is unavoidable.

Check [`tests/utils/`](../tests/utils/) before writing a helper:

| Helper | Use |
| --- | --- |
| [`user`](../tests/utils/user.ts) | Clicks and keyboard input |
| [`getForm`](../tests/utils/get-form.ts) | The fixture's `<form data-testid="form">`, narrowed |
| [`getBoundText`](../tests/utils/get-bound-text.ts) | Text of the `data-testid="bound"` element a `*.form.test.svelte` fixture renders |
| [`flushFormReset`](../tests/utils/flush-form-reset.ts) | Wait for `use:formReset` and the bound values it writes |
| [`flushMacrotask`](../tests/utils/flush-macrotask.ts) | Wait one macrotask for a timer or deferred listener; replaces `await new Promise((resolve) => setTimeout(resolve))` |
| [`netListenerCalls`](../tests/utils/net-listener-calls.ts) | Outstanding `window` listener count from an add/remove spy pair |
| [`expectInlineStyle`](../tests/utils/inline-style.ts) | Authored inline styles with relative units, which `toHaveStyle` resolves to `px` |
| [`expectNoContent`](../tests/utils/no-content.ts) | No child elements and no visible text. Use it instead of `toBeEmptyDOMElement`, which fails on the whitespace Svelte 3 and 4 keep |
| [`openTooltips`](../tests/utils/open-tooltips.ts) | Every portalled tooltip in the document |
| [`setMenuMetrics`](../tests/utils/set-menu-metrics.ts) | Stub the scroll metrics jsdom leaves at zero |
| [`treeItemById`](../tests/utils/tree-item-by-id.ts) | A tree node by `id`, narrowed |
| [`virtualWindowLayer`](../tests/utils/virtual-window-layer.ts) | The element that holds a virtualized list's rendered rows, narrowed |
| [`renderSSR`](../tests/utils/ssr.ts) | Server-render a component to normalized HTML and a queryable `document` (see [Server rendering tests](#server-rendering-tests)) |
| [`storage-mocks`](../tests/utils/storage-mocks.ts) | A `storage` event mock for cross-tab tests |
| [`countReads`, `expectLinear`](../tests/utils/fuzz.ts) | Characters a parser reads, and a check that 4 times the input reads at most 5 times as many |

Component folders keep their own `helpers.ts` for queries such as `getBodyRows` in [`tests/DataTable/helpers.ts`](../tests/DataTable/helpers.ts) and `openMenu` in [`tests/MultiSelect/helpers.ts`](../tests/MultiSelect/helpers.ts).

### Queries and interactions

- Use `data-testid` in unit tests only when roles are insufficient. E2E fixtures use `data-testid` routinely.
- Use the shared `user` helper from [`tests/utils/user.ts`](../tests/utils/user.ts) for clicks and keyboard input.
- Type fixture props with `ComponentProps<typeof Component>` from `svelte` where helpful.
- Change props with `await rerender({ prop })`. Without the `await`, Svelte 3 and 4 have not updated the DOM when the next assertion runs, so the test can pass without checking anything.
- Compare text with `toHaveTextContent` or a trimmed `textContent`. An `{#if}` beside a `<slot>` leaves whitespace text around the slot's content, and `bun fmt` restores the line breaks if you squeeze the markup to avoid it.

### What to test

- Regressions for bugs you fix. For a CSS-only bug, that means an e2e fixture that renders the broken state for `check:css:compare`, not a `tests/css/` assertion.
- Collection props (`rows`, `items`, `nodes`, and id arrays like `selectedIds`) mutated in place: `push` followed by `items = items`, and a Svelte 5 `$state` array spliced without reassignment. A component that compares the prop by reference, or keeps a copy of it, shows the old contents, and a stale lookup often surfaces only on the next interaction.
  - Add a case to [`tests/collection-prop-contract/cases.ts`](../tests/collection-prop-contract/cases.ts) rather than a test in the component's folder. One host fixture per mode runs every case, and [`coverage.test.ts`](../tests/collection-prop-contract/coverage.test.ts) fails for any `export let x = []` prop with neither a case nor an exemption.
  - Keep a case to one interaction, such as opening the menu, sorting, or calling `showNode`, and assert it shows the replacement. The cases test the component's change check, so repeating them per prop combination adds runs, not signal. Behavior specific to one component, like DataTable's `refreshRow`, stays in its own tests.
  - Exempt a prop the component recomputes on every update as `NO_REFERENCE_CHECK`. The coverage test checks that claim against the source and fails once a `prev`, `stable`, or `cached` copy appears, so the exemption can't outlive the code it describes.
  - A known failure gets `fails` with the reason, which runs it as `it.fails`. A fix then flips the test, and the PR removes the marker.
- Every prop after mount. [`prop-changes.svelte5.test.ts`](../tests/prop-changes.svelte5.test.ts) changes each prop of each component and compares the result with a fresh render, so don't write that test by hand. In [`prop-changes.data.ts`](../tests/prop-changes.data.ts), give a component the data it needs to render in `SETUPS`, and list a prop that is only a starting value in `KEPT` with the reason. The sweep skips ids, refs, icons, `open`, `transition` and read-only props.
- What every component does alike. [`component-laws.svelte5.test.ts`](../tests/component-laws.svelte5.test.ts) mounts each component with the same `SETUPS` and presses every key and control in it. It checks that a mount fires no event, a click fires each event once, IME and modified keys are left alone, Escape is used up or passed on, Left and Right swap in RTL, and a disabled or read-only field stays as it is. So don't write those tests by hand. When a law fails, fix the component. An entry in [`component-laws.data.ts`](../tests/component-laws.data.ts) is a bug still to fix, or has a comment that says why it is meant, and the fix that makes it pass takes it out.
- Hydration of the server's markup. [`hydrate-sweep.hydrate.test.ts`](../tests/hydrate-sweep.hydrate.test.ts) renders each component on the server with the same `SETUPS`, hydrates it, and fails if any markup changes. A component that has to change its markup, such as a chart that measures its width, is in the test's `KNOWN` with the reason.
- Existing prop combinations without your new prop. A prop that adds content next to something another prop hides (`valueText` beside a `hideLabel` label) can break the case where it is unset. The `valueText` tests covered `hideLabel` with value text but not without it, which is the case that regressed.
- Boundary inputs to pure utils: zero or negative sizes, empty collections, divide-by-zero, and out-of-range indices. Assert the defined fallback (clamp, empty, identity) rather than only that it doesn't throw.
- Generic/type contracts when adding `@template` props (see below)

Skip or avoid:

- A case another test already covers. Search the component's folder before adding one, since behaviors such as close events often have a dedicated file (`OverflowMenuClose.test.ts`) beside the main one. Extend the existing test or add a row to its table instead.
- A compiled-CSS test for a CSS-only change. See [What belongs in tests/css](styles.md#what-belongs-in-testscss).
- The docs site, or a script only maintainers run, such as the thumbnail audit. When one breaks, whoever runs it sees it. Test a script that shapes the package (`strip-comments`, the upgrade CLI) or chooses which tests CI runs (`css-delta`), since those fail in silence.
- A convention nothing breaks without, such as a prop with no description. Write it in the docs instead.
- `toBeEmptyDOMElement` to test that an element is empty. Svelte 3 and 4 keep whitespace text nodes in an element that looks empty. Use `expectNoContent`.
- `el.matches(":empty")` on a wrapper around a slot or a block that the stylesheet hides with `:empty`. jsdom counts the zero-length text nodes Svelte leaves there as content, and browsers don't. Assert `expectNoContent`, and check the style in e2e, as the SelectionBar tests do.
- A wall-clock limit on how long code takes. It fails under load: a 1,000 ms limit took 1,064 ms on a busy machine ([#5841](https://github.com/carbon-design-system/carbon-components-svelte/pull/5841)). Assert the work done instead: `countReads` and `expectLinear` in [`fuzz.ts`](../tests/utils/fuzz.ts) count the characters a parser reads, and [Counting redundant work](performance.md#counting-redundant-work) counts calls.
- A string literal for `Intl` output. ICU data differs between engines and CI images: Bun and Node name `zh-Hans` differently, ICU versions capitalize "portugués" differently ([#5374](https://github.com/carbon-design-system/carbon-components-svelte/pull/5374)), and only some engines list the `Etc/GMT+N` zones ([#5372](https://github.com/carbon-design-system/carbon-components-svelte/pull/5372)). Build the expected value with the same `Intl` call, such as `languageName("en", tag)`, or compare only what every engine agrees on, such as the name in lower case.

Add tests proportional to the change. A fix gets one test that fails without it, or none if nothing meaningful can be asserted. Watch it fail before you open the pull request: for a CSS fix, check out the old partial (`git show HEAD~1:css/_long-words.scss > css/_long-words.scss`), run `bun run build:css` and the e2e test, then restore the file and rebuild. Leave out negative twins of a positive test and rows that run the same code path as another row. Not every prop variant needs its own case. When cases differ only in their inputs (sizes, counts, close triggers), write one `it.each` table instead of copies.

A test that asserts absence (`not.toMatch`, an upper bound on a count, `toEqual([])` on an offender list) needs a positive assertion beside it that fails when the pattern stops matching: a lower bound, or a count of what it inspected. A test that reads source text matches whole declarations up to `;`, not single lines, since the formatter wraps long values. Break the source on purpose once and confirm the test fails.

ComboBox, Dropdown, and MultiSelect tests started as copies of each other, so a duplicate in one usually exists in the other two. Check all three when you prune one.

### Generics and type tests

`expectTypeOf` is a global in `bun test`. Use it in a `describe("Generics", …)` block to verify `@template` JSDoc flows through to consumer types. Pure type assertions do not require a runtime render.

Pattern from [`Button.test.ts`](../tests/Button/Button.test.ts) and [`ComboBox.test.ts`](../tests/ComboBox/ComboBox.test.ts):

```ts
import type ComboBoxComponent from "carbon-components-svelte/ComboBox/ComboBox.svelte";
import type { ComponentProps } from "svelte";

describe("Generics", () => {
  it("should support custom item types with generics", () => {
    type Product = { id: string; text: string; price: number };

    type ComponentType = ComboBoxComponent<Product>;
    type Props = ComponentProps<ComponentType>;

    // Optional props include `undefined`.
    expectTypeOf<NonNullable<Props["items"]>>().toEqualTypeOf<
      readonly Product[]
    >();
  });
});
```

Use `ComponentProps` and `ComponentEvents` from `svelte` for props and event payloads. For runtime smoke tests with custom item shapes, add a `*Generics.test.svelte` fixture ([`ComboBoxGenerics.test.svelte`](../tests/ComboBox/ComboBoxGenerics.test.svelte)).

### Other patterns

- Do not add `beforeEach(() => vi.clearAllMocks())`. [`tests/bun/globals.ts`](../tests/bun/globals.ts) already clears every mock before each test.
- Press keys right after opening, without `nextFrame()` or `flushDismiss()` first. Toggletip's `flush` helper waited a frame before every interaction, which hid an Escape listener that only turned on a frame later.
- In the Svelte 5 suite, `rerender({ x: undefined })` falls back to the fixture's default for `x` instead of clearing it. To toggle an optional prop off, give the fixture a separate boolean and compute the prop from it. See `enabled` in [`DatePickerDisplayFormat.test.svelte`](../tests/DatePicker/DatePickerDisplayFormat.test.svelte).
- jsdom drops the `contain` property. To test code that reads it, stub `getComputedStyle` for that element. See `clippedBy` in [`fit-align.test.ts`](../tests/utils/fit-align.test.ts).
- jsdom dispatches every event as a script's `dispatchEvent` does, with no microtask checkpoint between listeners. A browser runs queued microtasks after each listener of a user's click or key press, so a handler that defers with `tick().then()` runs before a later listener on the same event in a browser, and after it in jsdom. When the deferred work must follow another listener, defer it with `setTimeout`, and check the order in e2e.
- The `ResizeObserver` mock in [`tests/utils/setup-globals.ts`](../tests/utils/setup-globals.ts) reports a height of 100 px for every element, a microtask after `observe`. A component that measures, such as a list with measured rows, corrects for sizes no browser reports, so don't assert exact scroll positions in jsdom; check them in e2e.
- Svelte 5 rejects an element with `slot="…"` inside `{#if}` (`slot_attribute_invalid_placement`). To test a slot both filled and left out, write a fixture for each.
- A test that checks that an object is garbage collected (`gc()`, then `WeakRef.deref()`) clears the stack and retries. Bun's collector scans the stack conservatively, so a stale pointer can keep the object alive. Repeat `await flushMacrotask()`, `clobberStack(500)` and `gc()` up to 20 times, as in [`VirtualList.test.ts`](../tests/VirtualList/VirtualList.test.ts); an object something still holds survives every pass. To find what holds it, write `Bun.generateHeapSnapshot("v8")` to a file from the test and read the object's retainers.

### Server rendering tests

Components that fill state after mount (`onMount`, `afterUpdate`, a `batchStoreUpdates` flush, a store set from a child) render without that state on the server and for the first client paint. Test what a user sees without JavaScript.

Name the file `Foo.ssr.test.ts`, put `// @vitest-environment node` on the first line, and render with [`renderSSR`](../tests/utils/ssr.ts). Reuse a client test's fixture when it fits; otherwise add `Foo.ssr.test.svelte`:

```ts
// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import Select from "./Select.test.svelte";

it("marks the `selected` option", () => {
  const { document } = renderSSR(Select, { selected: "option-2" });
  const options = [...document.querySelectorAll("option")];

  expect(options.map((option) => option.hasAttribute("selected"))).toEqual([
    false,
    true,
    false,
  ]);
});
```

`renderSSR` wraps `render` from `svelte/server`. It strips Svelte's hydration comments, replaces random `uniqueId()` ids with `id-1`, `id-2` in first-seen order, and parses the result into a JSDOM `document`. Pass a context `Map` as the third argument for a child that reads its parent's context, or render a fixture that composes the parent.

- `onMount`, `afterUpdate`, `bind:this`, and actions do not run on the server, and `window`, `document`, and DOM classes such as `HTMLElement` do not exist. A `$:` block does run, so guard browser APIs in it with `typeof window === "undefined"` or move them into `onMount` or an action such as `dismiss`.
- A `tick().then()` queued from a `$:` block runs after a server render too. Return early when the element ref is unset; a rejection there is unhandled.
- When the server output is wrong, resolve the initial state synchronously (a registration index each child claims in script order) and let the store win once it is set. Do not move the work into `onMount`.
- Only test files in the `node` environment compile components for the server. A jsdom test file compiles every `.svelte` import for the client, so it cannot server-render the same fixture. To check hydration, see [Hydration tests](#hydration-tests).
- [`ssr-smoke.ssr.test.ts`](../tests/ssr-smoke.ssr.test.ts) renders every component in [`src/index.js`](../src/index.js) with default props, and again with `open` when it has one, and fails on a throw or on `undefined`, `[object Object]`, or `NaN` in the output. A new child component that needs its parent's context goes in its `NEEDS_PARENT` list.
- Svelte's server compiler can move a JSDoc `@type` comment onto an unrelated expression and wrap it in parentheses, which produces invalid JavaScript. The sweep fails with a `Parse failure` when that happens. Type a function with `@param` and `@returns`, and move casts out of directive arguments into a helper. A multi-line `$:` block in the component can set it off: move its body into a function and call that from a one-line `$:`. Run `bun run test ssr-smoke` after you change a `$:` statement.

### Hydration tests

A `*.ssr.test.ts` checks the HTML the server sends. A `*.hydrate.test.ts` checks what happens when the client takes that HTML over. Prefer `renderSSR` whenever the defect shows in the server HTML (a missing selection, a wrong attribute). Add a hydration test only when the problem appears during or after hydration: Svelte rebuilds server nodes, text typed before hydration is lost, the client's first render differs from the server's, or registration changes the page after mount (the first-paint jump in [Conventions](styles.md#conventions)).

[`hydrateFixtures`](../tests/utils/hydrate.ts) builds every fixture it is given twice with `Bun.build` and svelte-bun (a server bundle and a client bundle, both in Svelte's dev mode), renders each on the server with no DOM, then hydrates that HTML in jsdom and reports what changed. One call builds all its fixtures together, so call it once per file in `beforeAll` with a longer timeout. The build costs more than any one fixture, so add a fixture that needs no setup of its own to [`components.hydrate.test.ts`](../tests/components.hydrate.test.ts) instead of a new file. List every fixture in a `// @depends-on` comment:

```ts
// @vitest-environment node
// @depends-on tests/Select/Select.hydrate.test.svelte
import { fileURLToPath } from "node:url";
import { type HydrateResult, hydrateFixtures } from "../utils/hydrate";

const fixture = fileURLToPath(
  new URL("./Select.hydrate.test.svelte", import.meta.url),
);
let result: HydrateResult;

beforeAll(async () => {
  [result] = await hydrateFixtures([{ fixture, props: { selected: "md" } }]);
}, 120_000);

it("keeps the server nodes and paints the final state", () => {
  expect(result.identity.pct).toBe(100);
  expect(result.diffIgnoringIds).toEqual([]);
  expect(result.settledDiff).toEqual([]);
  expect(result.brokenRefs.settled).toEqual([]);
});
```

Svelte 5 repairs most mismatches without a warning: it rebuilds a swapped `{#if}` branch, lets the client's text and attributes win, and rewrites regenerated `uniqueId()` ids. A quiet console proves nothing, so assert on the diff and node identity rather than on `warnings`:

| Field | Meaning |
| --- | --- |
| `diffIgnoringIds` | Server DOM vs the DOM right after `hydrate()`, with random ids normalized. `[]` means the client kept what the server sent. |
| `identity.pct` | Share of server elements still in the document. Below 100 means Svelte discarded and rebuilt nodes; `identity.replaced` lists them. An element a portal moves to `body` still counts. |
| `settledDiff` | Changes made after mount (`onMount`, a registration flush). Assert `[]` when the server should already render the final state. |
| `brokenRefs.settled` | `aria-*`, `for`, and `headers` ids that match no element in the document. |
| `serverRenderError`, `hydrateError`, `errors` | Errors thrown on each side. |

- Svelte 5 always rebuilds `<option>` elements, so a native `<select>` lowers `identity.pct`. Check that `identity.replaced` lists only `option`s.
- jsdom has no layout. `matchMedia` evaluates `min-width` and `max-width` against a 1280 by 800 window, and `ResizeObserver` never fires.
- bivium can't follow the paths a test passes to `hydrateFixtures`, so it selects the test through `@depends-on`: CI runs it when a listed fixture, or a component or util the fixture imports, changes. `hydrateFixtures` fails when the running file leaves a fixture out. The harness files are `hermetic` in [`bivium.config.ts`](../bivium.config.ts), so they add no unknown.
- [`hydrate-smoke.hydrate.test.ts`](../tests/hydrate-smoke.hydrate.test.ts) has negative controls that show what each field catches.
- Run them with `bun run test hydrate`. They run in the `server` run (node environment) on Svelte 5 only. Build output goes to `node_modules/.cache/ccs-hydrate/` and is deleted after each call.

### Svelte 3 and Svelte 4 compatibility tests

The default `bun run test` harness uses Svelte 5. Separate workspaces under `tests-svelte3/` and `tests-svelte4/` run the same tests against older Svelte versions.

You only need these when fixing a failure reported from `bun run test:svelte3`, `bun run test:svelte4`, or their type-check scripts. Most changes do not require them.

These workspaces run `../tests/**/*.test.ts` except `tests/Snippets/**`, `*.ssr.test.ts`, `*.hydrate.test.ts`, `tests/utils/ssr.test.ts`, `tests/css/**` (compiled SCSS does not depend on the Svelte version), and the slow suites that never render a component, such as `tests/QRCode/qr-encode.test.ts`. Pull requests run the Svelte 3 harness only. The Svelte 4 harness runs on pushes to master, where a Svelte 4-only break fails the push. A test that imports a Svelte 5 only module (`svelte/server`, runes, snippets) must be in the `pathIgnorePatterns` of both harnesses' `bunfig.toml`, and in [`tsconfig.compat-check.json`](../tests/tsconfig.compat-check.json) together with every helper that reaches the module. One included file that imports `tests/utils/ssr.ts` loads Svelte 5's types into the Svelte 3 and 4 type checks and breaks unrelated icon props.

Before running a compatibility script, install that workspace's dependencies from its lockfile. Each runs `bun test` from its own directory, where svelte-bun compiles with that directory's Svelte; without a local `node_modules`, it finds the root's Svelte 5. From the repo root:

```sh
(cd tests-svelte3 && bun ci) && bun run test:svelte3
(cd tests-svelte4 && bun ci) && bun run test:svelte4
```

A run can pass every test and still fail, on an error outside any test: `bun test` reports it under `# Unhandled error between tests`. Find the test that started the work it comes from, rather than the one it lands in.

### Svelte async mode tests

Apps compiled with Svelte's `experimental.async` run the library differently. Svelte can render between two `$:` statements, and a removed `{#each}` block reads its `{@const}`s once more before it's destroyed. A row that looks itself up in a map kept by another `$:` statement can get `undefined` (#5688). In a keyed `{#each}`, read what a row needs from the row itself, or set the list and its lookup in one statement.

A fixture named `*.async.svelte5.test.svelte` compiles with `experimental.async`, which puts the whole test file in async mode, library components included. The collection prop contract runs every case that way. To sweep a component's existing tests in async mode, run `bun run test:async tests/<Component>`. Async mode's `tick()` waits on a frame, so under `vi.useFakeTimers()`, and in [`useTransitionClock`](../tests/utils/transition-clock.ts), frames run on the real `setImmediate` ([`tests/setup-async.ts`](../tests/setup-async.ts)): `tick()` settles on the next turn while `setTimeout` stays on the fake clock.

## E2E testing

E2E tests run in Chromium against HTML fixtures that Bun bundles and serves, and the `@webkit` tests in WebKit too. They are written against Playwright's API and run under `bun test` on [statius](https://github.com/metonym/statius), which drives Chromium's headless shell over the DevTools protocol and WebKit over its inspector pipe (see [the runner](#the-bun-test-runner)). The fixtures build in [`e2e/build.ts`](../e2e/build.ts), with the plugins in [`e2e/bun-plugins.ts`](../e2e/bun-plugins.ts).

Run the full suite:

```sh
bun run test:e2e
```

Run a focused component or pattern:

```sh
# Single test file
bun run e2e ./e2e/breakpoint.test.ts

# Tests whose name matches a pattern (for example "Breakpoint" or "sm breakpoint")
bun run e2e ./e2e/breakpoint.test.ts -t "sm breakpoint"
```

### How fixtures are served (local vs CI)

Each fixture is an `.html` page in `e2e/fixtures/`. How they are served depends on the environment, controlled by the `CI` env var: the `e2e` script in `package.json` passes `statius test` a `--serve` command for local runs and a `--serve-ci` command for CI.

- **Locally**: the runner starts Bun's **dev server**, [`e2e/dev.ts`](../e2e/dev.ts). It bundles a page when it's first asked for and again after an edit, with Svelte's development checks, so there is no build step. The first visit to the host page bundles every fixture it can mount, which takes a few seconds.
- **In CI**: the runner builds every page once with [`e2e/build.ts`](../e2e/build.ts) and serves the output with [`e2e/serve.ts`](../e2e/serve.ts). Bundled assets load faster and with less run-to-run variance than the dev server, which bundles each page on its first request in the process the browser workers compete with for CPU.

CI uses port 4173. Locally each checkout has its own port, from [`e2e-port.ts`](../scripts/e2e-port.ts), so two checkouts can run at once and each keeps its server warm; pass `--base-url http://localhost:<port>` after `bun run e2e` to use another. Neither path needs a manual build. To reproduce the CI build locally, for example to debug a build-only failure, build the fixtures once:

```sh
bun e2e/build.ts
```

The output lands in `e2e/fixtures/dist/` (gitignored). Serve it with `bun e2e/serve.ts --port 4173`, which reads the build once at startup, or run the whole CI path in one command:

```sh
CI=true bun run e2e --no-daemon --workers 2 ./e2e/
```

| Do | Why |
| --- | --- |
| Import a stylesheet from a fixture as usual | [`e2e/bun-plugins.ts`](../e2e/bun-plugins.ts) adds it to the page as a `<style>`, untouched. Bun's CSS bundler lowers `inset-inline-*` to `:lang()` selectors that a `dir="rtl"` page doesn't match, and on the host page it would apply every fixture's sheet at once |
| Render a fixture on the server with [`renderOnServer`](../e2e/helpers/ssr.ts) | It renders through [`e2e/render.ts`](../e2e/render.ts) in its own Bun process |

To add a new E2E test, copy the Breakpoint example. Create these files:

| File                                     | Purpose                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `e2e/fixtures/MyComponentFixture.svelte` | Svelte component that renders the component under test. Use `data-testid` on elements you want to query.         |
| `e2e/fixtures/my-component.ts`           | Entry script that mounts the fixture into `#app`. Use the shared `mount()` utility from `./mount`.               |
| `e2e/fixtures/my-component.html`         | HTML page with `<div id="app"></div>` and a script tag loading the entry module.                                 |
| `e2e/my-component.test.ts`               | E2E tests. Import `test` and `expect` from `./helpers/host` (see below), use `page.goto("/my-component.html")` in `beforeEach` (or once, in a test that batches read-only cases), then `page.getByTestId(...)` to assert. |

Example fixture mount (`my-component.ts`):

```ts
import MyComponentFixture from "./MyComponentFixture.svelte";
import { mount } from "./mount";

mount(MyComponentFixture);
```

Keep the entry to exactly that: one fixture import, `./mount`, and the `mount()` call. Anything else, such as an extra stylesheet, makes the page navigate instead of using the host.

### Web fonts

CI loads IBM Plex from the network, so a page lays out text in the fallback font first, then again when the font arrives. Locally the font usually comes from the cache before the first layout, so a measurement that goes stale on CI passes. To reproduce, delay the font requests before the page loads, and compare with a copy mounted after `document.fonts.ready` ([`e2e/tag-set-font.test.ts`](../e2e/tag-set-font.test.ts)):

```ts
await page.route(/s81c\.com/, async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  await route.continue();
});
```

### Tests share one host page per worker

A test that imports from [`e2e/helpers/host.ts`](../e2e/helpers/host.ts) runs on one page per test worker ([`e2e/fixtures/host.html`](../e2e/fixtures/host.html)) that loads the CSS and Svelte once. `page.goto("/my-component.html")` remounts that fixture in place instead of loading a page, which made the median test about four times faster. Any URL whose entry does more than mount one fixture navigates as usual.

Between tests the host unmounts the fixture and resets what a fresh page would not have: leftover portals, `<style>` tags a test added, `<html>` and `<body>` attributes, focus and the pointer focus mode a click leaves (a key press clears it, so `focus()` matches `:focus-visible` again), scroll, storage, the URL query, viewport, media emulation and permissions. It parks the pointer in the bottom-right corner, since Chrome sends hover events for content that mounts under a pointer it has seen. `page.reload()` remounts the fixture and keeps storage, and the `context` fixture is the host page's context.

| Do | Why |
| --- | --- |
| Import from `statius/test` instead when a test needs `addInitScript`, `page.clock`, `test.use({ viewport })`, a route or its own context | Those apply on a page load, which the host skips. |
| Poll a layout read (`expect.poll`, `toPass`) that follows an action scheduling work for the next frame, or wait for that frame. A menu or popover that fits itself re-aligns a frame after it opens; see [`menu-button-edge.test.ts`](../e2e/menu-button-edge.test.ts) and [`combo-button.test.ts`](../e2e/combo-button.test.ts) | A read taken once races that frame. A menu read before its fit frame failed this way. Slow page loads used to hide these races; on the host they fail. |
| Wait for `document.fonts.ready` before you read a position or size | The fallback font and IBM Plex measured text 1px apart, so a read before the font loaded failed on some runs. |
| Turn off animations before you measure: `page.addStyleTag` with `animation: none`, as the buttons block in [`rtl.test.ts`](../e2e/rtl.test.ts) does | A rotating element's box changes with its angle. A loading spinner measured 16px at one point in its turn and 20px at another. |
| Add new markup at the end of a shared fixture (`ForcedColorsFixture.svelte`, `RtlFixture.svelte`), and scope broad selectors | `style(page, ".bx--popover-contents")` reads the first match. A Toggletip added above the plain Popover changed what the caret test measured. A block added earlier also shifts the CSS paths in the [layout sweep](#layout-sweep) keys, so known findings show up as new ones. |
| In an RTL check, measure every part that has a physical margin or offset, such as an icon, not only the text | ProgressStep's label passed while its icon kept its gap on the wrong side, and the label touched the icon. |
| Give an open overlay (a modal, a tearsheet) its own fixture, not a place in one that other cases share | It covers the page and takes the pointer. The open Tearsheet in `SsrLayoutFixture.svelte` made the picker cases start their menus open instead of clicking them ([#5859](https://github.com/carbon-design-system/carbon-components-svelte/pull/5859)). |
| Keep text in `RtlFixture.svelte` short enough to fit at 320px | Its open SideNav covers the content at 672px and 320px, so the layout sweep's hover lands on the nav. A truncated label there fails `no full text`, even when the component sets a `title`. |
| Run `bun build:css` after you switch branches, before e2e | The compiled `css/all.css` is not committed. A sheet left from another branch fails tests that pass in CI. |

A leak the reset misses shows up as a failure that depends on which tests ran earlier in the worker. Run the file with `--workers=1 --repeat-each=3` to reproduce it.

### Read-only checks share one page

Each test pays for its setup: a remount on the host, or a page load (about 300 to 400ms in CI) for files that still navigate. When cases only read the page (layout, computed styles, attributes, a hover or focus state), load the fixture once and check every case in one test. See [`forced-colors.test.ts`](../e2e/forced-colors.test.ts), [`hidden-label.test.ts`](../e2e/hidden-label.test.ts) and [`consumer-override.test.ts`](../e2e/consumer-override.test.ts).

| Do | Why |
| --- | --- |
| Loop over a case table and assert with `expect.soft(value, caseName)` | One load instead of one per case, and a failing run names every broken case, not just the first. |
| Run hover and focus cases after the static ones | Hover and focus persist and would change later reads. |
| Keep tests that open, filter, type or scroll separate, or restore the state after each case | State left by one case changes what the next one reads. |
| Keep each batched test under about 5 seconds | `bun test` spreads files, not cases, across workers; one long test holds its worker. |
| Assert an expected failure with a single read and `not`, not `test.fail()` around a retrying matcher | A retrying matcher that never matches waits out its 5 second timeout every run. |

### Layout checks

[`e2e/helpers/parity.ts`](../e2e/helpers/parity.ts) exports `parity`, an `expect` with [plautus](https://github.com/metonym/plautus)'s matchers, and sets the rule defaults for this library's markup: which classes hide text on purpose, which generated ids a path steps past, and which tooltips hold the full value of cut-off text. `parity(scope).toHold(rule, options)` runs a layout rule of the component guidelines, by name, on a `Page`, a `Locator` or an array of them. Each measures in one `evaluate` after the fonts load, fails naming each offending element with the numbers it measured, and fails when it finds nothing to check, so it carries its own positive assertion. Edges may differ by 0.5 CSS px.

```ts
await parity([label, input]).toHold("aligned", { edge: "inline-start" });
await parity(rows).toHold("pitch");
await parity(page).toHold("overflow");
```

The rules are `aligned` (a shared edge or baseline), `pitch` (one row pitch, a multiple of 4 px), `fits` (no overflow, and a full value for cut-off text), `borders` (no nested borders), `overflow` (no page overflow) and `ring` (one ring per element under forced colors). `toHold(["fits", "borders"])` runs several in one pass and names only those that break. plautus's `docs/rules.md` gives each exact rule and what it skips. After an action that lays out in the next frame, wrap the call in `expect(...).toPass()`. `audit(scope, rule)` from plautus returns the findings instead of failing.

### Colors and pixels

For WCAG contrast of an element against what a viewer sees behind it, use `contrastOf(locator, { property })` from plautus: it composites the element's `color`, `fill` or border over every translucent background and applies each box's opacity. `contrastRatio(fg, bg)` takes two colors you read yourself. Both return `undefined` when they can't measure, so an unmeasured pair fails. To read a screenshot's pixels, use `pixels(locator)` or `pixels(png)` in the test, then `.at(x, y)` and `.count(colors)`, rather than drawing it on a canvas in the page.

### Axe

`await parity(page).toHold("axe", { include: "#app" })` runs axe on the fixture and fails with each node and the rule it breaks. It also takes `exclude`, `disableRules` and `runOnly`, as `AxeBuilder` from `statius/axe` does.

### Layout sweep

[`helpers/layout-sweep.ts`](../e2e/helpers/layout-sweep.ts) runs the page-wide layout, focus and touch checks on every page in `e2e/fixtures/`, with plautus's [`sweep`](https://github.com/metonym/plautus/blob/master/docs/rules.md#sweeps). `layout-sweep-1.test.ts` to `layout-sweep-4.test.ts` each register the pages whose names start with one range of letters (`a-d`, `e-m`, `n-s` and `t-z`), since the e2e runner spreads files over workers, not tests, and the whole sweep in one file took 110 s on one CI worker. Each names its range in its `@depends-on-each` glob, so bivium knows which pages each file opens, and a fixture whose name doesn't start with a-z fails the sweep. It skips `host.html` and `index.html`. It mounts each fixture again for each variant:

| Variant | Checks |
| :--- | :--- |
| `1280` (px wide, 720 px high) | `overflow`, `borders`, `fits`, `focus` (each Tab stop changes by 3:1 and isn't covered), `touch` (no control shows only on hover) |
| `672`, `320` | `overflow`, `borders`, `fits` |
| `1280-forced` (forced colors) | `borders`, and `ring` once for each `listbox`, `grid`, `treegrid`, `tree`, `tablist`, `menu`, `menubar` and `radiogroup` |

At `1280` and `320`, [`helpers/cut-text.ts`](../e2e/helpers/cut-text.ts) also looks for two cuts that `fits` doesn't see. They have no baseline, so each one fails:

- **`no dots`.** A field shows part of its value or placeholder without an ellipsis. Set `text-overflow: ellipsis` on it.
- **`end padding`.** Cut text runs closer to the end of its row than 8 px, or than the row's own start padding when that is less. Put the padding on the row or on its last item.

Before it measures, it waits for the fonts, finishes running transitions and stops looping animations at their start. `aligned` and `pitch` need selectors, so they stay in each component's tests.

Each fixture's baseline, `e2e/__plautus__/layout-sweep/<fixture>.chromium.sweep.json`, lists its findings on `master`. The sweep compares findings by a key: variant, check, kind and a short CSS path. The key holds no pixel values, and the path skips ids that `uniqueId` generates. The `message` holds the numbers; the sweep shows it and does not compare it. Each fixture is one test, and it fails in two cases:

- **A new finding.** The failure lists its key and message, and the principle it breaks, for example `+ 320 | fits | no full text | button[data-testid="long-operational"] > span.bx--tag__label`. Fix it. If the design is intended, update the baseline and give the reason in the PR.
- **A baseline entry that no longer occurs.** Update the baseline to drop it. While a fixed finding stays in the baseline, it could come back without a failure.

A failure also writes what the page found to `e2e/.plautus/artifacts/` (ignored by git), to diff against the baseline. In CI a failing shard uploads that folder as the `e2e-plautus-<shard>` artifact, kept for 3 days: `gh run download <run id> -n e2e-plautus-<shard>`. Update the baselines of the fixtures that run:

```sh
# Every fixture, about 2 minutes
PLAUTUS_UPDATE=1 bun run e2e ./e2e/layout-sweep-1.test.ts ./e2e/layout-sweep-2.test.ts ./e2e/layout-sweep-3.test.ts ./e2e/layout-sweep-4.test.ts

# One fixture: the failure names its file
PLAUTUS_UPDATE=1 bun run e2e ./e2e/layout-sweep-3.test.ts -t "sweep tabs.html$"
```

Read the diff before you commit it. Dropping entries is always fine. Add an entry only for an intended design, and give the reason in the PR. A new fixture's first run writes its baseline outside CI; in CI a missing baseline fails.

A new fixture page joins the sweep, which the new test's own file doesn't run: run `bun run test:changed:e2e`, or the sweep for that page, before you push. Keep a fixture's readouts wrappable. A `JSON.stringify` readout has no break points and overflows at 320 px; join its items with `", "`.

CI runs Chromium on Linux, and the baseline must match it. A few lines of text measure a few pixels apart on Linux and macOS. A finding that comes and goes between runs of the same code, or occurs on one platform only, goes in `UNSTABLE` in the helper, under its fixture, with its reason. The sweep leaves those out of the comparison and the baseline. Check a change to the sweep with `--rerun-each=3`, and read the first CI run.

CI runs the sweep when a change reaches a fixture page, which covers `src/`, `css/` and `e2e/fixtures/`. On a pull request it opens only the pages the change reaches: each sweep file declares its pages with `// @depends-on-each`, bivium lists the reached ones, and the e2e job names that list in `BIVIUM_CASES`. bivium also splits a sweep file's pages across e2e shards by their recorded durations, and then the job names each shard's pages per file in `BIVIUM_SHARD_CASES`. `bun run test:changed:e2e` does the same locally. With no list, as on `master` or after an edit to the sweep itself, it opens every page, which takes about 1.5 minutes on one worker.

[`pointer-focus-ring.test.ts`](../e2e/pointer-focus-ring.test.ts) sweeps every fixture the same way for focus rings the pointer draws. On each page, at 1280px and 360px, it clicks the text of each focusable element that is not a control, and fails on any new ring in `$focus` that no `:focus-visible` element explains. It has no baseline, so every finding is a bug.

[`mirror-sweep.test.ts`](../e2e/mirror-sweep.test.ts) opens every fixture in both directions and fails on a box that isn't as far from the right edge in RTL as it was from the left edge in LTR. `mirror-sweep.baseline.json` lists the boxes that keep their side on `master`, and the sweep fails on a new one and on an entry that no longer occurs. Update the pages that run with `MIRROR_UPDATE=1 bun run e2e ./e2e/mirror-sweep.test.ts -t "tabs.html$"`, and add an entry only for a box that is meant to stay, such as a number or a code sample.

A few gotchas:

CI runs every E2E test in Chromium, and some in WebKit too: the files listed in the `changes` job's "Pick WebKit e2e tests" step, and in them only the tests tagged `{ tag: "@webkit" }`. Tag a test there when it checks something Safari has done differently: focus return, Tab order, RTL carets and hit testing, or native radios. Run them with `bun run e2e --browser webkit -t @webkit ./e2e/<file>`. When a test fails locally in WebKit, run it on `master` before you blame your change, and note a failure that already exists in the PR. A WebKit difference a test can't work around gets `test.skip(browserName === "webkit", reason)` for Safari's own behavior, or `test.fixme` with the issue for a bug, so the report names it.

Before you call a WebKit-only failure a rendering bug, look at what Safari draws. Caret offsets (`document.caretPositionFromPoint`) don't prove visual order: Safari draws a field's `-5` correctly but reports its offsets reversed. `new Bun.WebView({ backend: "webkit" })` runs the system Safari engine and can `screenshot()`, `click()`, `type()` and `press()`; WebKit element screenshots can stall waiting for fonts.

`selectionStart` is `null` on `type="number"`. To test where a click puts the caret in a number field, click, type a digit, and read the value.

On macOS, WebKit's Tab key skips buttons and links with no `tabindex` by default, as Safari does. Button sets `tabindex="0"`, so Tab reaches it there, but not a tag's close button or a Toggletip's trigger. CI runs WebKit on Linux, which stops on them, so don't count Tab presses: press until the target has focus, reach it another way, or run the Tab part of the test in Chromium only.

For components that hide content with CSS (for example ComposedModal), `toBeVisible()` can lie because the element stays in the DOM. Prefer `toHaveClass(/is-visible/)` on the container, or assert on `aria-hidden` / `inert`.

`getByText("Row 1")` also matches "Row 10", "Row 11", and so on. Use `getByRole("cell", { name: "Row 1", exact: true })` or a more specific selector when content can overlap.

Scroll anchoring corrections can land more than two animation frames after a scroll. To catch them, wait with a timeout between scroll steps (80ms is enough), not `requestAnimationFrame`. Check that the test fails with the fix reverted. See [`virtual-list-spacer.test.ts`](../e2e/virtual-list-spacer.test.ts).

To measure blank frames in a virtualized list, listen for `scroll` on `document` in the capture phase. That listener runs before the component's own handler, while the DOM still holds the previous window, so the part of the viewport no row covers is what the browser painted. See `recordGaps` in [`virtual-list-fast-scroll.test.ts`](../e2e/virtual-list-fast-scroll.test.ts).

Headless Chromium has no scrollbar to drag. Send large `page.mouse.wheel` deltas, one per frame, to stand in for a fast drag.

`page.keyboard.press` calls in a loop without waits land inside one frame, faster than anyone types. Use that to reproduce timing races, and wait between presses only when the test judges a settled position. A race can fail in only some runs: one round of 12 presses failed 4 runs in 10. Repeat the sequence inside the test, and check with `--repeat-each=10` that it fails with the fix reverted. See [`listbox-virtualized.test.ts`](../e2e/listbox-virtualized.test.ts).

To cover an opt-in mode with existing assertions, have the fixture read a query flag and run the suite once for each value. The measured-menu suites run a second time with `?optimizeFastScroll`.

Write a fixture's script as `<script lang="ts">`, with `as const` on literal arrays such as `{#each ["sm", "lg"] as const as size}`. `bun run check:fixtures` checks it with the repo's `strict` config and fails on any error not in `e2e/fixtures.baseline.json`. It doesn't read a plain JS script, so a fixture without `lang="ts"` goes unchecked.

Add a link to `e2e/fixtures/index.html` so the fixture is reachable from the index page.

### The `bun test` runner

Test files import `test` and `expect` from [`e2e/helpers/host.ts`](../e2e/helpers/host.ts), or from `statius/test` for a fresh page, and `parity` from [`e2e/helpers/parity.ts`](../e2e/helpers/parity.ts) for the layout rules and axe. statius starts one `chrome-headless-shell` per test worker, which every file the worker runs shares, and each `statius/test` page gets its own browser context, as in Playwright. WebKit starts once per file. Install the browsers once with `bunx statius install chromium webkit`.

`bun run e2e` runs `statius test`, which starts the fixture server unless one of this checkout's answers on its port, and passes what it doesn't own to `bun test`. A test's default timeout is 30 s; set `STATIUS_TEST_TIMEOUT` to change it. Set `STATIUS_CHROMIUM_PATH` to use another Chrome build, and `STATIUS_DEBUG=1` to log each protocol command, reply and page event. A `test.skip()` inside a running test passes instead of skipping and prints `(skip)` with its reason. `page.clock` fakes timers, `Date` and `performance.now` in the page; `toMatchAriaSnapshot` matches a template's children in order, as Playwright does by default. A CDP session's `send` returns what its caller names: `cdp.send<{ nodes: AXNode[] }>("Accessibility.getFullAXTree")`. CI runs 4 workers and 2 retries per shard; a test that passes on a retry passes the run.

Locally, statius leases Chromium from its daemon, one per machine. It keeps the browsers, host pages and fixture server warm between runs, so a one-file run takes about 1 s instead of 2, and it caps every run, worktree and agent on the machine at 2 browsers. CI doesn't use it, since each job runs once. Pass `--no-daemon` or set `STATIUS_DAEMON=0` to start a browser of your own; `bunx statius daemon status` shows the daemon's browsers and leases, and `bunx statius daemon stop` ends it.

It waits differently from Playwright, and both differences can fail a test that passes there:

| It | Where Playwright | So |
| --- | --- | --- |
| Checks an assertion or an action's target once per animation frame, in the page | Polls from Node every 100 ms or more | A read can land in a frame Playwright skips: a portal's one-frame duplicate, or layout read before a frame-late scroll. A strict-mode violation fails only if it lasts to the timeout |
| Acts at once when nothing on the page can move the target: no pending `requestAnimationFrame`, no DOM change an observer could answer, no scroll and no running animation. Set `STATIUS_QUIET=0` to wait two frames before every action | Waits for the target to hold still over two frames | A click costs about 3 ms instead of 35 ms, and an action never races an element that is about to animate |

When a test passes in Playwright and fails here, look first for an animation, a frame-late scroll or a substring match the test doesn't account for, as the side panel's slide-in in [`forced-colors.test.ts`](../e2e/forced-colors.test.ts) and `getByText("Saved")` in [`unsaved-changes.test.ts`](../e2e/unsaved-changes.test.ts) were.
