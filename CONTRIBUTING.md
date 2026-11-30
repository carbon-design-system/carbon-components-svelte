# Contributing

If you're not sure what to build or how to approach a change, [file an issue](https://github.com/carbon-design-system/carbon-components-svelte/issues) before opening a PR.

## Guides

This file covers setting up the project, commit messages and pull requests. The guides in [`contributing/`](contributing/) cover the rest:

| Guide | Covers |
| --- | --- |
| [Code style](contributing/code-style.md) | Conventions for `src/`, names, Carbon v11 size aliases, typing with JSDoc, and adding a component |
| [Component documentation](contributing/component-docs.md) | The docs site's component pages: where they live, examples, prose, and the new component checklist |
| [Custom styles](contributing/styles.md) | The SCSS partials that patch Carbon v10, their conventions, the CSS checks, and the browser baseline |
| [Checks](contributing/checks.md) | Formatting, linting, type checks and scoped test runs, and what CI runs on a pull request |
| [Testing](contributing/testing.md) | Unit tests, server rendering and hydration tests, the Svelte 3 and 4 harnesses, and E2E tests |
| [Performance benchmarks](contributing/performance.md) | Benchmarks, counting redundant work, measuring in a browser, and child registration |
| [Maintainer guide](contributing/maintainers.md) | Merging, releases, and the post-release checklist |
| [Component guidelines](COMPONENT_GUIDELINES.md) | API, accessibility, motion and design rules for components that compose several Carbon elements |

## Prerequisites

Codebase:

- [Bun](https://bun.com/docs/installation)

Use Bun as the package manager and task runner. Run package scripts with `bun <script>` and one-off binaries with `bunx <bin>`.

## Project set-up

Fork the repo and clone your fork:

```sh
git clone <YOUR_FORK>
cd carbon-components-svelte
```

Set the original repository as the upstream:

```sh
git remote add upstream git@github.com:carbon-design-system/carbon-components-svelte.git
# verify that the upstream is added
git remote -v
```

### Set up

```sh
bun setup
```

This installs root and docs dependencies, generates TypeScript definitions and `docs/src/COMPONENT_API.json`, and builds the theme StyleSheets in `css/`. Run `bun setup` again after a pull that changes a `package.json`. A missing package can fail without an error: the docs dev server sends its HTML page for a missing font, and the site falls back to Arial.

Component documentation lives in `docs/`. The site builds with Bun and Svelte 5: [svelte-bun](https://github.com/metonym/svelte-bun) compiles its components and its Markdown pages (`.md`, through `docs/scripts/page.ts`), and `docs/src/router.ts` routes them. The plugins in `docs/scripts/bun-plugins.ts` resolve `carbon-components-svelte` to the repository root, so edits under `src/` show up in the docs without a separate package link.

To preview the docs site locally:

```sh
cd docs
bun dev
```

The site serves at http://localhost:5173/; set `PORT` for another. An edit updates the open page without a restart.

A production build (`cd docs && bun run build`) writes `docs/dist/` in a few seconds, and `bun run preview` serves it.

| Do | Why |
| --- | --- |
| Leave `svelte` out of `docs/package.json` | The docs use the root's copy, as `src/` does. Two copies put two runtimes on the page, which renders nothing; svelte-bun fails the build with `SB_DUPLICATE_SVELTE` instead. `docs/bunfig.toml` turns off peer installs, which would add the second copy. |
| Import `virtual:site` for the package's version and repo, and for `DEV` | The build and the dev server both serve it, from `docs/scripts/site-module.ts`. |

## Development workflow

Create a topic branch from `master`. Keep your PR focused and your branch current with upstream `master`.

```sh
git checkout -b new-feature
```

Run the [checks](contributing/checks.md) on what you changed before you commit.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

[optional body]
```

Subject line:

- Keep it concise: one line, imperative mood
- Common types: `fix`, `feat`, `docs`, `chore`, `test`, `refactor`. A commit
  that adds a prop, slot, or public field is `feat`, even when it fixes a bug
- Scope is the component or area; multi-word names are lowercase with dashes: `combo-box`, `code-snippet`, `data-table`, `ui-shell`, `accordion-item`
- Omit scope when the change spans many areas (`docs: …`, `chore: …`)
- Append `!` after the scope for breaking changes: `fix(accordion-item)!: …`.
  A change is breaking when it changes what a form submits, what
  `bind:value` holds, or a default behavior, even when no type changes.
  Add a `BREAKING CHANGE:` footer with a short before and after
- `fix` is for bugs in a published release. If the buggy code was only
  ever on an unreleased commit (introduced since the last tag), use
  `chore` instead, since it never shipped as a bug. See also
  [What each commit holds](#what-each-commit-holds)
- `feat` and `fix` are for what consumers get, since the changelog lists
  them. A helper that `src/index.js` doesn't export is `chore(utils)`, a
  fix to `scripts/`, a test helper or an e2e harness is `chore`, and a
  fix to the docs site is `chore(docs)`
- `perf` bodies must state the measured effect: a before/after number
  (bundle size, benchmark timing, operation count), not just a
  description of the change. See [Performance benchmarks](contributing/performance.md)

Examples:

```
fix(combo-box): close dropdown on outside click
docs(tree-view): fix slottable inline editing example
chore(deps-dev): bump svelte-bun, jsdom
```

Body (optional):

A body is not required. Add one when context helps reviewers or when closing an issue.

- Lead with the root cause or prior (broken) behavior, naming the
  specific selector, function, or mechanism at fault, then state the
  fix. Don't just restate the diff; a reviewer can already read that
- Reference the issue: `Fixes #1000` or `Closes #1000` (GitHub auto-closes on merge). Open the link first: a reference to a missing issue closes nothing
- At most 2-3 sentences, full sentences, no bullet lists
- Wrap lines at 72 characters for readability in `git log`

Example with body:

```
fix(data-table): associate cells with column headers

Cells never set aria-labelledby, so screen readers couldn't announce
a cell's column header. Point each cell at its column header id.
Fixes #3162
```

Example `perf` body with a measured effect:

```
perf(css): drop the redundant .popover qualifier on direction ::before

.bx--popover--{dir} never renders without .bx--popover on the same
element, so appending it to the compound filtered nothing, only
added specificity.

all.css 671418 -> 671274 B min, 72110 -> 72099 B gzip.
```

Avoid vague subjects (`fix bug`), PascalCase or camelCase scopes (`fix(ComboBox):`), and long subjects. Move detail to the body. Prefer `Fixes #N` in the body over PR numbers in the subject.

## Submit a pull request

Follow [Commit messages](#commit-messages) for each commit in your branch.

### What each commit holds

PRs land with a rebase merge, so each commit reaches master and the changelog.

- A `feat` or `fix` commit holds its own `src/` and `tests/` changes and nothing under `docs/`. Ship docs as a separate `docs(...)` commit.
- Fold a fix or refactor of code that the same PR adds into the commit that adds it. Otherwise the changelog lists a fix for something that never shipped.
- A types-only change is `fix` or `feat` only when the generated consumer types change. They're gitignored, so run `bun build:docs` at the merge base and on your branch and diff the `src/**/*.d.ts` output. Internal types are `chore(types)`. A behavior bug that a type cleanup turns up gets its own `fix` commit with a test.
- Resolve rebase conflicts inside the commits they touch. Never push a "resolve rebase onto master" commit.

### Keep your branch current

Rebase your branch onto current `master` before you ask for a merge. Do not merge `master` into it. Master adds checks often (strict component script types, `sveld/context-any-type`, `bun fmt --check`, aria-forwarding coverage, `require-leading-heading`), so a green run on an old base does not show that the PR passes them.

```sh
git fetch upstream
git rebase upstream/master
```

Two PRs can each pass and still break master together. #5740 skipped Pagination's page input with `:not(.bx--pagination__page-number-input)`, and #5645 moved that class from the input to the field root. The exclusion stopped matching, and RTL Pagination broke. After a rebase over a PR that renames or moves a class, search `css/`, `src/` and `e2e/` for selectors that name it.

A branch older than the `bun fmt` reformat (0dedc0007) conflicts in almost every file it touches. Rebase it onto 2ef731752, which adds the `bun fmt` config but not the reformat, run `bun fmt` on the files each commit changes, then rebase onto `master`.

### Resolve conflicts in shared test files

`e2e/forced-colors.test.ts`, the shared e2e fixtures, `e2e/rtl.test.ts` and import lists conflict often, because many PRs append to them. Keeping both sides is usually right, but a merge tool that keeps both sides line by line can still break the file. After you resolve one, check that:

- each new test sits inside the right `describe`, not inside another test
- no list entry or import appears twice
- imports are still sorted (`bun fmt <file>`)
- the spec still passes locally

### Open a PR

Push your branch, then open a PR comparing `<YOUR_USER_ID>/feature` to `origin/master`.

In the description:

- Lead with the problem, then the fix, in a short paragraph.
- For a visual change, add a Before/After table of screenshots: the same example and viewport, Before from `master`, in White and Gray 100. Add RTL or forced-colors shots when the change touches them.
- For a stacked PR, say what it is stacked on and the merge order. Where you can, write tests that pass in either order, so the stack can merge in any order.

## Moved sections

These headings keep links to the old sections working.

#### [Best practices](contributing/code-style.md#best-practices)
#### [Code style](contributing/code-style.md)
#### [Carbon v11 size aliases](contributing/code-style.md#carbon-v11-size-aliases)
#### [Component format](contributing/code-style.md#component-format)
#### [Typing with JSDoc](contributing/code-style.md#typing-with-jsdoc)
#### [Creating a component](contributing/code-style.md#creating-a-component)

#### [Component documentation](contributing/component-docs.md)
#### [Example conventions](contributing/component-docs.md#example-conventions)
#### [New component checklist](contributing/component-docs.md#new-component-checklist)

#### [Custom styles (patching Carbon v10)](contributing/styles.md)
#### [Conventions](contributing/styles.md#conventions)
#### [Guards](contributing/styles.md#guards)
#### [Size growth](contributing/styles.md#size-growth)

#### [Checks](contributing/checks.md)
#### [What CI runs on a pull request](contributing/checks.md#what-ci-runs-on-a-pull-request)
#### [Changing CI](contributing/checks.md#changing-ci)

#### [Testing](contributing/testing.md)
#### [Unit tests](contributing/testing.md#unit-tests)
#### [Server rendering tests](contributing/testing.md#server-rendering-tests)
#### [Hydration tests](contributing/testing.md#hydration-tests)
#### [E2E testing with Playwright](contributing/testing.md#e2e-testing-with-playwright)
#### [Layout sweep](contributing/testing.md#layout-sweep)

#### [Performance benchmarks](contributing/performance.md)
#### [Counting redundant work](contributing/performance.md#counting-redundant-work)
#### [Measuring in a browser](contributing/performance.md#measuring-in-a-browser)
#### [Batching child registration](contributing/performance.md#batching-child-registration)
#### [Per-item children](contributing/performance.md#per-item-children)

#### [Maintainer guide](contributing/maintainers.md)
#### [Merging](contributing/maintainers.md#merging)
#### [Release](contributing/maintainers.md#release)
#### [Post-release checklist](contributing/maintainers.md#post-release-checklist)
