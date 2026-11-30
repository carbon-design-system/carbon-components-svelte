# Performance benchmarks

This guide covers benchmarks and the other ways to measure a performance change, and the patterns those measurements led to.

Benchmarks live in `bench/`, split into two tiers by filename convention. Both tiers run on [ostia](https://github.com/metonym/ostia) (Bun-native) — no vitest, no mitata.

**Pure-logic tier** (`bench/*.bench.ts`) benches a standalone util module directly — no Svelte, no DOM. Run it straight under bun via the `ostia` CLI:

```sh
# Whole file
bunx ostia bench bench/treeCheckboxState.bench.ts

# Only task(s) whose "group/name" id matches a substring — much faster while
# iterating on one new case in a file with many
bunx ostia bench bench/treeCheckboxState.bench.ts --filter "no cascade"
```

To check a change against master, `bun run bench:ab` runs every pure-logic file with `ostia ab --base origin/master`: both trees in one process, in alternating rounds, so machine load cancels out. It confirms flagged tasks in fresh processes and fails on the geometric mean, which catches a broad slowdown more reliably than one task's. Pass `--filter` to narrow it. The Perf workflow runs the same comparison on a `perf:` PR, or one labeled `performance`, and nightly on master against the commit the previous nightly ran on, with the table in the job summary. It fails at a 4% geomean, not ostia's 1.5%, since runners measure about 2.5% noise.

Numbers from this tier are representative of real-browser V8 behavior (no jsdom involved), so it's the right tier for validating algorithmic or data-structure choices — proving a `Set`-over-`Array` change actually helps, or that a function stays O(n) instead of drifting to O(n²), with real measurements instead of a guess.

**Component tier** (`bench/*.dom.bench.ts`) mounts a real component. ostia itself is Bun-native and has no jsdom or `.svelte`-compile support built in, so this tier supplies both itself via `--preload ./bench/dom-preload.ts` (see that file) — a script that installs jsdom globals (`document`, `window`, the same `matchMedia`/`ResizeObserver`/etc. mocks `tests/utils/setup-globals.ts` uses for the unit-test suite) and registers a `Bun.plugin()` loader that compiles `.svelte` files with the Svelte compiler directly (stripping `<script lang="ts">` via `Bun.Transpiler` first, where used — `bench/fixtures/*.svelte` all use it, `src/**/*.svelte` doesn't). A `projects` entry in `ostia.config.ts` gives `bench/*.dom.bench.ts` that preload and the `browser` condition below, so pure-logic files run without them. Running the whole component tier is just:

```sh
bun run bench
```

`bench/*.dom.bench.ts` also needs `svelte`'s package.json `exports` to resolve to its `browser` condition (the client runtime) instead of `default` (the server-rendering build, which throws `lifecycle_function_unavailable` on `mount()`) — that's what `ostia.config.ts`'s `bunFlags: ["--conditions=browser"]` is for. Running a single file directly works the same way: a file given on the command line replaces the config's `suites` list, and the `projects` entry still supplies its preload and flags:

```sh
bunx ostia bench bench/dropdown.dom.bench.ts
```

jsdom has no layout or paint, so treat this tier as a same-harness regression detector (did this change make mount/interaction meaningfully slower than before), not a real-browser latency number.

A new bench file, either tier, follows the same shape as an existing one — copy the closest match (for example `bench/treeCheckboxState.bench.ts` for pure-logic, `bench/dropdown.dom.bench.ts` for component) rather than starting from scratch. A few conventions and gotchas to carry over:

- Pure-logic files don't have a `.range()`/`.args()` bench-registration equivalent (mitata's old parameterized-sweep API) — `task()` takes a fixed name and zero-arg fn. Loop over ostia's built-in `range(start, end, multiplier?)` and call `task(`${size} nodes`, () => work(size))` per point, all inside one `group(name, () => { ... })` so the printed table's `Relative` column compares sizes within that case. Setup code before the `task()` call in the loop body runs once per size value (unmeasured); only the closure passed to `task()` is timed.
- Pass `{ gc: true }` as the third argument to a **pure-logic** `group(...)`/`task(...)` call whose case(s) allocate non-trivially per call (sorting or copying an array, building objects) — check the file's top-of-file comment for which groups need it. Without it, Bun's default batching (many calls back-to-back with no GC in between) can mis-calibrate and report numbers inflated by 20-60x. Cross-check a surprising absolute number against a plain `performance.now()` loop before trusting it. Set it per group (or per task, for a standalone `task()` outside any group) rather than the suite-wide `--gc` CLI flag, so a single suite file can freely mix gc-needing and gc-free cases (see `bench/virtualize.bench.ts`, which does both).
- Do **not** add `{ gc: true }` to a **component-tier** (DOM) bench. Forcing a real GC after every iteration over a large jsdom DOM object graph is far more expensive than over plain JS objects, and can trip real thermal throttling that silently inflates every number in the same run — including unrelated cases in the same file (this happened during initial mitata benchmarking and is why the component tier has never used it).
- Component-tier files call `cleanup()` from `@testing-library/svelte` inside the benched closure so DOM nodes don't pile up across thousands of samples of the *same* task. There's no per-task teardown hook across *different* tasks in one suite file, though — every `group()`/`task()` call in a file registers (and, for module-scope setup code, runs) up front, unlike mitata's `run()`, which drove one bench's generator (setup → sampling → any code after its `yield`) to completion before starting the next. A file with several cases that each need their own persistent, freshly-opened component instance (not just a fixed prop set) should scope every query through `within(instance.container)` (see `bench/dropdown-highlight.dom.bench.ts`, `bench/multiselect-toggle.dom.bench.ts`) rather than an instance-global `getByRole`/`getByText` — the latter queries the whole document and throws "found multiple elements" once a second instance is mounted, since both now coexist for the file's entire run instead of one at a time.
- Time the dimension that actually scales. A 3000-row × 4-column mount will not catch a rows×columns cell rebuild. Operator actions (select-all, ArrowDown, filter keystroke) need their own case if that is the claim. A `performance.now()` loop around the click or key plus `tick()` is enough.
- A Carbon React (or other sibling) perf PR is a hypothesis for this tree. Carbon React's select-all fix was O(N²) `includes`. This DataTable already assigns `selectedRowIds = selectableRowIds` and membership is a `Set`. Isolated click cost was sub-millisecond on a virtualized table; a sentinel-plus-exceptions model was slower. Measure the operator here before changing the model.

## Counting redundant work

When the claim is "this expensive call should not happen", count the call instead of timing it. Counts are deterministic, jsdom times are not. A throwaway test file is enough, no bench harness needed:

- Wrap the expensive method on the live instance AFTER mount, so mount-time calls are excluded, then drive 200 updates and report the count plus a `performance.now()` range. If the instance is created before the test can reach it, wrap the constructor with `vi.mock` (see [`DatePickerRedundantSet.test.ts`](../tests/DatePicker/DatePickerRedundantSet.test.ts)).
- Get the "before" number from the parent commit in a temporary `git worktree` with `node_modules` symlinked, not from a stash. The stash stack is shared across worktrees. DatePicker's month and week tests fail in such a worktree because flatpickr's plugins don't resolve through the symlink; run those in a real install.
- Report counts as exact and times as a range over 2 to 3 runs, and say when ranges overlap. "Median 5.3 to 3.7 ms, ranges overlap" is an honest result. A lone best-case number is not.
- Turn the finding into a permanent test with all three cases: equal values do not call the method, a genuinely different value does, and the same array mutated in place and then reassigned to itself does too. A guard that never updates is worse than no guard, and one tested only with new arrays passes while in-place edits go stale.
- Time in production mode, never under the default `bun run test`. Svelte 5's dev mode captures a stack trace on every state write (`get_stack`/`get_error`), which inflated a `ComboBox` re-render probe by roughly 5 to 10x in past audits and — because the inflation scales with the number of state writes per case — can change which suspect looks slowest. Counts are unaffected, only milliseconds are. Use `bun run test:perf <file>`, which runs `bun test` one file at a time with `NODE_ENV=production`: svelte-bun then compiles without dev mode and sets the runtime `DEV` flag Svelte reads from `esm-env` to false, as the compiler flag alone would not. This does not apply to `bench/*.dom.bench.ts` — that tier compiles with the Svelte compiler directly (`generate: "client"`, no `dev` option, so it's already off) and never goes through `bun test`.
- Count with a callback prop (`export let onCompare = () => {}`) on the fixture, not by mutating an `export let` object from inside the fixture — a mutated object is a new reference on every read, which both invalidates reactive statements that shouldn't re-run and wrecks the timing you're trying to measure.
- Always include a control case that is a constant expression in the markup (`prop={build()}`, no reactive dependency) and must show zero extra calls. If the control re-runs, the counter is measuring something else, not the case under test.
- A one-off probe file is throwaway, not a permanent test: put it under `tests/zzprobe/`, prefix `Zz`/`zz`, and delete it (and any scratch config) once you've written down the numbers. `.gitignore` already excludes `tests/zzprobe/`, `**/zz*.test.ts`, `**/Zz*.test.svelte`, and `zz.*.config.ts` so one can't be committed by accident.
- To see where time actually goes, CPU-profile one case in production mode:

  ```sh
  NODE_ENV=production bun --cpu-prof --cpu-prof-dir=/tmp/prof test --isolate <file>
  ```

## Measuring in a browser

jsdom has no layout, paint, or observer timing, so neither bench tier nor `test:perf` can show a forced layout or an interaction delay. For those claims, build a production bundle of a small page that imports the components from `src/` with `Bun.build`, serve it with `bun e2e/serve.ts --dir <outdir>`, and drive it with Playwright in Chromium.

| Do | Why |
| --- | --- |
| Count layouts and style recalcs with CDP `Performance.getMetrics` (`LayoutCount`, `RecalcStyleCount`) around the action. | Counts stay stable on a busy machine, where milliseconds swing 2 to 3 times between identical runs. |
| Build the base commit and the change side by side, alternate them round by round, and report medians. | Back-to-back batches pick up whatever else the machine was doing. Only interleaved comparisons hold up. |
| Time input to flushed and laid out (dispatch, wait a task, read `offsetHeight`), and use Event Timing only as a cross-check. | Event Timing reports in 8 ms steps with a 16 ms floor, and the first interaction after load includes first-frame presentation. A ComboBox "40 ms open" was about 4 ms of script. |
| Repeat interaction timings at 4x CPU throttling (`Emulation.setCPUThrottlingRate`). | A 120 ms hitch on a laptop is 464 ms on a slow phone, and that's the case a fix has to cover. |
| Check the page for live `Range` objects and page-wide `MutationObserver`s before blaming a component. | The browser updates every live `Range` on each DOM change. 2,000 of them made a 1,000-row sort 3 times slower. Highlight API painters should register `StaticRange`s. |
| For leaks, mount and unmount (or open and close) in batches, then compare listener counts from CDP `DOMDebugger.getEventListeners` on `window`, `document`, `body`, and `html`, `document.body` children, and heap from `Runtime.getHeapUsage` after `gc()` (launch with `--js-flags=--expose-gc`). | Heap that keeps growing batch after batch is a leak. Heap that levels off after the first batch is warm-up. |

## Batching child registration

Each child that calls `store.update()` during mount copies the whole registry. N children means N copies. Every `derived` or `$: ... $store` subscriber re-runs on each one. `Tabs`, `OverflowMenu`, `ContentSwitcher`, `UserAvatarGroup`, `ProgressIndicator`, `TagSet`, `Select`, `ContextMenuRadioGroup`, and `Menu` all hit this. Wrap the update with [`batchStoreUpdates`](../src/utils/batch-store-updates.js) so those N calls flush once.

```js
const batchedUpdate = batchStoreUpdates(store);

function register(item) {
  batchedUpdate((current) => [...current, item]);
}
```

- Put every mutator for that store on the same queue. A direct `store.update()` in the same mount pass can read an array that is still missing a not-yet-flushed batch.
- `batchStoreUpdates` flushes on a `Promise.resolve().then()` microtask, not `afterUpdate`. A comment that warns against deferring work because of `afterUpdate` does not apply.
- `afterUpdate` still runs once right after initial mount, before the batched flush, while the store is empty. A one-shot flag set in `register()` itself gets consumed by that empty call. Set it inside the batched update function, as `Tabs.svelte` does with `needsDomSync`.
- Don't measure in `onMount` while the registry is still empty. Children register in the batched flush after mount, so the read finds nothing to lay out and still forces a layout per instance. `TagSet` skips its mount-time measure until tags have registered.
- The flush never runs during server rendering, so anything rendered from the batched store is empty on the server and for the first client paint. See [Server rendering tests](testing.md#server-rendering-tests).
- Inside the batched updater, dedup and patch against the updater's own accumulator, not a `derived` store from outer scope. The derived store is the last flushed value, so a same-batch id looks unregistered. See `add()` in `ProgressIndicator.svelte`.
- Component-bench a new group or list's mount at a few sizes before shipping. A `performance.now()` loop around `render()` is enough to catch this.
- Matching `register()` code can still measure differently. If the consumer runs behind `tick()`, a synchronous `render()` never waits for that work. `TagSet` and `UserAvatarGroup` share an `insertByDomOrder` register shape. Only the avatar group's `$:` block runs synchronously, so only that one showed the cost.
- A Svelte child per option is still registration cost. Pagination's page list uses native `<option>` elements; page sizes still use `SelectItem` because that set is small. See [`Pagination.svelte`](../src/Pagination/Pagination.svelte).

## Per-item children

A component that renders a library component once per row or option pays for every instance, even in production builds. Svelte compiles each file on its own, so a child still costs a context lookup, rest-props proxies, its `$:` blocks, and a listener per forwarded event. `DataTable` renders its row selection inputs, and `MultiSelect` its option checkboxes, as plain markup for this reason.

| Do | Why |
| --- | --- |
| Fold a child into plain markup only when it renders per item in an unbounded, non-virtualized loop and the parent already owns its state. | A child that builds stores or context fallbacks (`Checkbox`, `RadioButton`) cost 90 to 200 µs per instance. A thin wrapper or an icon cost 15 to 30 µs, which nobody feels below hundreds of instances. |
| Keep icon components. Don't inline their SVG markup. | The saving is small, and every copy of the path data has to be kept in sync. |
| Before folding, list everything the child does besides markup: form reset, click workarounds, `overflowTitle`, context. | Plain markup silently drops it. `MultiSelect` needed its own reset hook, and `DataTable` its own Firefox shift-click workaround ([`forward-shift-click.js`](../src/utils/forward-shift-click.js)). |
| Compare normalized markup (sorted attributes and classes, plus `checked` and `indeterminate`) before and after, on Svelte 3, 4, and 5. | Dropping a `{...$$restProps}` spread changes how attributes are written. Svelte 5 writes `disabled` on a `div` as a property, so the attribute disappears. Svelte 3 and 4 write `value={undefined}` on an input as `"undefined"`. |

