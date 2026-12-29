# Checks

This guide covers the checks to run on a change before you push it, and what CI runs on a pull request.

See [Best practices](code-style.md#best-practices) for scoping. Run checks against what you changed. Full-repo runs are slow and surface unrelated failures.

The shortest loop, in order:

| Step | Command | Cost |
| --- | --- | --- |
| Everything below that CI would fail on, before you push | `bun run verify` | About 6 s, then the unit tests your branch can reach. It prints one line per step and the output of the steps that fail. `--no-tests` leaves the tests out, `--e2e` adds the E2E tests, and `--base <ref>` compares with another branch, as in a stack |
| Format and lint what you touched | `bun fmt <paths> && bun lint --fix <paths> && bun lint:svelte --fix <paths>` | Under a second |
| Run the unit tests your branch can reach | `bun run test:changed` | Plans in under a second, then runs `bun run test` on the selection. A rerun skips the files that passed on the same inputs; it sees a rebuilt file git ignores only if the test names it in `@reads` or `@depends-on`. `bun run test:changed --no-skip` runs them all |
| Rerun only the unit tests that just failed | `bun run test:failed` | Reruns the files the last `bun run test` reported a failure in, from its junit report in `node_modules/.cache/bun-test/`. Use it to tell a real failure from one that only fails under load |
| Type-check tests after an API change | `bun build:docs && bun test:types` | `build:docs` refreshes the generated `.d.ts` |
| Type-check `src/` itself | `bun build:docs && bun test:src-types && bun test:src-svelte` | `static-checks` runs both on every PR, and unit tests don't catch what they report |
| Regenerate the string table after adding or changing a string | `bun build:docs && bun run build:strings` | It reads `COMPONENT_API.json`, which `build:docs` writes. `tests/scripts/strings.test.ts` fails on a stale `i18n/strings.json` |
| Type-check tests on Svelte 3 and 4 | `cd tests-svelte3 && bun ci && bun run test:types`, then the same in `tests-svelte4` | After `build:docs`. Each checks against its harness's own `node_modules/svelte`, which `bun ci` installs from its lockfile |
| Type-check the docs site after changing `docs/` | `bun build:docs && bun run test:docs-types && (cd docs && bun run typecheck:examples)` | The docs-examples workflow runs both on a docs change. `typecheck:examples` checks each page, as the site's preprocessors compile it, and each framed example against the library's generated `.d.ts`. A second run checks only what changed |
| Run the E2E tests your branch can reach | `bun run test:changed:e2e` | Chromium only, as `test-e2e` in CI. About 7 s more to plan when `css/` changed |
| See what CI will run | `bun run test:plan` | Same plan as CI, with the reason for any full run. `bunx bivium why <test>` shows why a test was picked |

Don't run `bun run test` or `bun run test:e2e` to check a change. CI runs the same selection on the PR, and master runs everything after a merge.

`bun lint` and `bun fmt` need Bun 1.5.0 or later, the version in [`.bun-version`](../.bun-version): `bun upgrade`. `bun fmt` formats JavaScript, TypeScript, JSON, HTML and Svelte; Sass, Markdown and YAML are left as written. `bun lint` lints JavaScript and TypeScript, and skips `.svelte` files, which it can't parse without ESLint. [svelte-lint](https://github.com/metonym/svelte-lint) (`bun lint:svelte`) lints those: it hands their scripts and markup expressions to `bun lint`, with the same rules, and checks their markup with its own rules and the Svelte compiler's a11y warnings. The options for all three live in [`bunfig.toml`](../bunfig.toml): `[lint]` for the scripts and `[svelte-lint]` for the markup.

```sh
# Specific paths: whatever is on disk now
bun fmt src/DataTable && bun lint --fix src/DataTable && bun lint:svelte --fix src/DataTable

# Staged files only (what a commit would include): also `bun run lint:changed`
bun fmt --staged && bun lint --staged --fix && bun lint:svelte --staged --fix

# Files that differ from master, committed or not
bun fmt --changed && bun lint --changed && bun lint:svelte --changed
```

`bun lint:svelte --watch` lints the components again each time one is saved, in tens of milliseconds, with the template and a11y problems first and `bun lint`'s after.

`bun run lint:all` formats and lints the entire repository. Reserve it for broad sweeps.

In a component, the scripts' rules know how Svelte works. `items = items` in a legacy component's `<script>`, a top-level `$:`, `export let size = undefined` and `let { a } = $props()` aren't reported, but the same code anywhere else is. A `// eslint-disable-next-line` comment works in a `<script>` as it does in a `.ts` file, and `<!-- svelte-ignore a11y_... -->` silences a compiler warning.

There is no `lint` script. `bun lint` is the built-in linter, and a `lint` script that called it would run itself under a stable Bun, which has no linter.

For unit tests, match a pattern against test file paths instead of running the whole suite:

```sh
bun run test DataTable
```

The full suite (`bun run test`) is slow and can hit unrelated flaky UIShell focus failures. Scope to the component you touched.

`bun run test` starts one worker per two cores and per 4 GB of memory, whichever is fewer ([`test-workers.ts`](../scripts/lib/test-workers.ts)). On an 8 GB M2, a worker per core used twice the CPU of two workers, finished no sooner, and timed out tests that pass. Pass `--parallel=<n>` for another count, and a lower one if a run is killed for lack of memory (exit code 137).

`bun run test:changed` runs every unit test your branch can affect, including uncommitted edits. CI uses the same selection for unit and E2E tests, on pull requests and on pushes to `master`. The selection comes from [bivium](https://github.com/metonym/bivium), configured in [`bivium.config.ts`](../bivium.config.ts). It follows imports, so a `Button` change also runs the `Modal` tests that render a `Button`. `bun run test:plan` prints the plan without running it. The sweeps that mount every component (`prop-changes`, `component-laws`, `hydrate-sweep` and `ssr-smoke`) mount only the ones your change reaches. A lint or format option in `bunfig.toml` selects no test ([`bunfig-narrower.ts`](../scripts/lib/bunfig-narrower.ts)).

For the E2E selection (`test:changed:e2e`, `test:plan`, and CI), a `css/` change compiles the stylesheets E2E pages load at the merge base and on your branch, then selects only the E2E tests whose pages render a changed rule ([`css-narrower.ts`](../scripts/lib/css-narrower.ts) over [`css-delta.ts`](../scripts/lib/css-delta.ts)). A plain `bun run test:changed` skips that compile, since it runs unit tests only. crassus's `compileAt` caches each compile in `node_modules/.cache/crassus` by `css/` tree, so planning again after a commit is instant. It finds those pages by the classes a rule requires, so spell class names in source: literally (`"bx--tag--red"`) or as a prefix before an interpolation (`bx--tag--{type}`, `` `bx--btn--${kind}` ``). A rule that requires no class (`:root`, a theme token, `@keyframes`) or only classes no source spells runs every E2E test.

`bun test:src-svelte` fails on any type error and `bun lint:svelte` on any Svelte compiler warning (a11y, unused CSS); see [Component script types](code-style.md#component-script-types). `bun test:types` runs [svelte-typecheck](https://github.com/metonym/svelte-typecheck), which reports each error at its `.svelte` line; `bun test:types:svelte3` and `bun test:types:svelte4` check the same files against Svelte 3 and 4.

To make repeated `bun test:types` runs faster, set `SVELTE_TYPECHECK_DAEMON=1` to keep svelte-typecheck alive between runs; `bunx svelte-typecheck stop` stops it.

Three process traps:

- Read the exit code, not the tail. A tail can hide the errors above it. Gate commits on the checks themselves: `bun fmt --check <paths> && bun lint <paths> && bun lint:svelte <paths> && bun run test:types && git commit ...`.
- `bun test:types` reporting that a new prop or event "does not exist" usually means the generated `.d.ts` is stale, not that the code is wrong. Run `bun build:docs` first. This bites after a rebase as well as after an API change.
- Before calling a failure flaky, rerun it once and compare. The same assertion failing with the same value is deterministic, even if the file passes alone; run it together with the file before it to reproduce the order. A test that fails and then passes on retry shows as `N flaky`, and the run stays green, so check that line in the e2e summary. If CI fails a test and your machine doesn't, even on the same shard with the CI build, suspect a race with a frame or timer that CI load exposes. Look for a listener or state the component turns on a frame or task after the action. A test that presses a key right after a click is usually correct. Fix the component rather than adding a wait to the test.

Other runs that pass in CI but fail locally are stale local state too:

| Symptom | Fix |
| --- | --- |
| Local E2E can't start its server | Something else holds this checkout's port, which `bun scripts/e2e-port.ts` prints. Check `lsof -iTCP:<port> -sTCP:LISTEN`, or pass `--base-url http://localhost:<free port>` |
| Svelte 3/4 tests run against Svelte 5 | Install each harness: `cd tests-svelte3 && bun ci`, and the same in `tests-svelte4` |

## What CI runs on a pull request

The `changes` job picks the tests once, from the same graph as `bun run test:changed`, without installing dependencies. A `css/` change is the exception: it installs and compiles CSS, about 8 s, cached for reruns and for later pushes that leave `css/` alone. The other jobs start from its selection.

CI runs the `test:plan` selection; see [`checks.yml`](../.github/workflows/checks.yml) for the jobs. bivium splits the E2E tests into up to three shards by each file's recorded duration, which the `e2e-timings` job records from every push to `master`; the unit shards split the same way through `bun test --timings`.

A second push to a PR repeats most of the first push's tests. The plan in the `changes` job counts them ("unit results: 41 of 60 selected tests already passed on the same inputs"), from the store the `test-results` job saves for that PR. This only measures: every selected test still runs. The `test-results` summary names any test that failed on inputs it had passed on.

A push to `master` plans against the last push whose run passed, not the commit before it, so a test that failed or was cancelled since then runs again. With no green push to plan against, and on a manual run, everything runs. A push cancels the master run still in progress, since the newer run covers its commits too. A PR that only touches `docs/**` or Markdown skips the workflow.

GitHub runs no `pull_request` workflow while a PR has merge conflicts. If a PR shows no checks at all, rebase it.

To find the files whose edits run the most tests, run `bunx bivium cost --since "30 days ago" --no-narrowers`. It replays master's history through the selection, each commit with the config it had, so check a file it ranks high against today's config with `bun run test:plan` before you change anything.

A PR runs a whole suite when the selection can't be trusted. `bun run test:plan` lists each reason under `reasons`:

| Cause | Fix |
| --- | --- |
| A change to the selector (`bivium.config.ts`, `scripts/lib/bunfig-narrower.ts`, `scripts/lib/css-narrower.ts`, `scripts/lib/css-delta.ts`) | None needed. The selector can't vouch for itself |
| A changed file outside the graph's roots | Add the file's directory to `roots` in `bivium.config.ts` if tests import it |
| A changed setup or helper file that no test imports | None needed. It's wired in through config, so the whole suite runs |
| A test whose dependencies the graph can't read: a computed import path or `page.goto` URL, or a disk read without `// @depends-on <glob>` (or `// @reads <glob>` for files read as text) | Fix the test. It otherwise runs on every PR |

## Changing CI

A PR that edits `.github/workflows/` runs every suite, so its own run can't show a selective path: a CSS-only change, a one-shard E2E selection, or a cache hit. To see one, open a draft PR based on your branch with the smallest change that takes that path (a comment in a `.scss` partial, a line in one component), read the run, and close it.

| Do | Why |
| --- | --- |
| Compare step times with `gh run view <id> --json jobs --jq '.jobs[] \| .name as $j \| .steps[] \| "\($j) \| \(.name) \(((.completedAt\|fromdate)-(.startedAt\|fromdate)))s"'` | The run summary shows only job totals |
| Expect a PR's `actions/cache` to restore only from master and the PR's own earlier runs | GitHub scopes caches by branch, so warming one from another PR does nothing |
| When code that matches master fails, compare the `bun install vX` line with the last green run | `setup-bun` installs the latest Bun, so a Bun release can change behavior overnight |

