import type { Config } from "bivium";
import { bunfigNarrower } from "./scripts/lib/bunfig-narrower.ts";
import { cssNarrower } from "./scripts/lib/css-narrower.ts";

// Types only, so `bivium plan` runs before an install: CI's changes job
// plans every PR without one.
export default {
  base: "origin/master",
  // CI plans before the install, when there is no node_modules to cache in.
  cache: ".bivium/cache",
  suites: {
    unit: {
      tests: "tests/**/*.{test,spec}.{js,jsx,ts,tsx,mjs,mts,cjs,cts}",
      run: "bun run test {files}",
      // `test:changed` skips a test that already passed on the same inputs,
      // read from the report `bun run test` writes. CI skips none: it counts
      // them, and its test-results job writes the store.
      results: "local",
      report: "node_modules/.cache/bun-test/unit.xml",
      root: "tests",
      // Read only by `test:types` (svelte-typecheck), which runs whenever the
      // unit job does. `tests/tsconfig.json` isn't one: Bun reads it to
      // transform the tests.
      nonInputs: [
        "**/*.test-d.ts",
        // Loaded only by `test:async` (tests/setup-tests.ts), which CI
        // doesn't run.
        "tests/setup-async.ts",
        "**/tsconfig.compat-check.json",
        "tests/env.d.ts",
      ],
      // The Svelte 3/4 harnesses run the same unit tests with bunfig.toml
      // files of their own. Bun reads tests/tsconfig.json to transform the
      // tests.
      wiring: ["tests-svelte{3,4}/**", "tests/tsconfig.json"],
      // `bun test` loads them before every test file, so every test depends
      // on them and on what they import. bunfig.toml names the packages: its
      // preload compiles the components, and its `environment` is jsdom.
      setup: [
        // In `setup`, not `wiring`, which no narrower can cut: it also holds
        // the `bun lint` and `bun fmt` options (bunfig-narrower.ts).
        "bunfig.toml",
        "pkg:svelte-bun",
        "pkg:jsdom",
        "tests/bun/*.ts",
        "tests/setup-tests.ts",
      ],
      // `bun test` runs the code; `test:types` checks the types on its own.
      types: false,
    },
    e2e: {
      tests: "e2e/**/*.{test,spec}.{js,jsx,ts,tsx,mjs,mts,cjs,cts}",
      // Chromium under `bun test`, as CI runs it.
      run: "bun run e2e --workers 2 {files}",
      results: "shadow",
      // One CI job per shard, balanced by each file's recorded duration
      // (.bivium/timings/e2e.json, which the e2e-timings job records on
      // master): the fewest whose slowest sums to 2 minutes of tests,
      // about 40 s on 4 workers. A second runner's setup costs about
      // 25 s, so a small selection takes one.
      shards: { targetMs: 120_000, max: 3 },
      root: "e2e",
      urls: { "/*": "e2e/fixtures/*" },
      pages: "e2e/fixtures/**/*.html",
      // The `e2e` script runs every test on statius; it builds and serves
      // the fixtures in CI and starts the dev server locally.
      wiring: [
        "e2e/{build,serve,dev,dev-plugin,bun-plugins}.ts",
        "e2e/bunfig.toml",
        "scripts/e2e-port.ts",
        "scripts/lib/carbon-alias.ts",
      ],
      // The perf harnesses and the dev server they start, which no e2e test
      // runs.
      nonInputs: [
        "e2e/fixture-server.ts",
        "e2e/selector-stats.ts",
        "e2e/transition-perf.ts",
        // Read only by `check:fixtures` in static-checks.
        "e2e/fixtures.baseline.json",
        "e2e/tsconfig.fixtures.json",
      ],
      types: false,
    },
  },
  // The framed DatePicker, History and ResourceExplorer pages are examples an
  // e2e test renders from `src`. `tests/scripts/strings.test.ts` reads `i18n/strings.json`.
  roots: [
    "src",
    "tests",
    "e2e",
    "css",
    "scripts",
    "docs/src/pages/framed/AuditLog",
    "docs/src/pages/framed/CostEstimate",
    "docs/src/pages/framed/DatePicker",
    "docs/src/pages/framed/Gallery",
    "docs/src/pages/framed/History",
    "docs/src/pages/framed/ImportCsv",
    "docs/src/pages/framed/NamesAndValues",
    "docs/src/pages/framed/ResourceExplorer",
    "docs/src/app-frame-address.ts",
    "docs/src/audit-log-samples.ts",
    "docs/src/code-view-height.ts",
    "docs/src/cost-estimate-samples.ts",
    "docs/src/gallery-samples.ts",
    "docs/src/icon-words.ts",
    "docs/src/import-samples.ts",
    "docs/src/names-and-values-samples.ts",
    "docs/src/search.ts",
    "docs/src/search-names.ts",
    "docs/scripts/cache-prune.ts",
    "bunfig.toml",
    "crassus.config.ts",
    "codemods",
    "i18n",
  ],
  ignore: [
    "**/*.md",
    "docs/**",
    "examples/**",
    "bench/**",
    "thumbnails/**",
    "ostia.config.ts",
    "carbon.yml",
    "telemetry.yml",
    "LICENSE",
    ".gitignore",
    ".gitattributes",
    ".git-blame-ignore-revs",
    ".github/FUNDING.yml",
    // Workflows that run no tests, and config only they read. checks.yml is
    // left out: a change to it has to run the suites it runs.
    ".github/labeler.yml",
    ".github/workflows/{codeql,deploy-docs,docs-examples,perf,pr-labels,prune-runs,release}.yml",
  ],
  // The fixture and hydration builds alias the package name to `src/`
  // (scripts/lib/carbon-alias.ts).
  alias: { "carbon-components-svelte": "src" },
  // Installed by a dependency, imported without being declared.
  external: ["axe-core", "dom-accessibility-api"],
  // Tools CI runs on its own: a bump that only reaches them selects nothing.
  inert: ["ostia", "@types/*"],
  edges: {
    "css/*.css": ["css/**", "scripts/build-css.ts"],
    // How a `.d.ts` names a component: TypeScript reads `Button.svelte.d.ts`.
    "src/*/*.svelte.js": "src/$1/$2.svelte",
    "src/viz/*/*.svelte.js": "src/viz/$1/$2.svelte",
  },
  self: [
    "bivium.config.ts",
    "scripts/lib/bunfig-narrower.ts",
    "scripts/lib/css-narrower.ts",
    "scripts/lib/css-delta.ts",
  ],
  // An importer left pointing at a deleted component can't resolve it, so it
  // already runs as unknown.
  importOnly: ["**/*.svelte"],
  hermetic: [
    // The e2e host reads only the fixture entry of the URL each test opens,
    // which the test's own navigation already reaches. A blanket `@reads` on
    // every entry made any fixture change select every e2e test.
    "e2e/helpers/host.ts",
    // The hydration harness builds and imports only the fixtures its caller
    // passes. Each `*.hydrate.test.ts` names them in `@depends-on`, so it
    // runs when they or a component they render changes.
    "tests/utils/hydrate.ts",
    "tests/utils/hydrate-build.ts",
    // The fixtures' stylesheet plugin reads the sheets the fixtures import,
    // which those imports already reach. e2e/render.ts renders the fixture
    // its caller names, and each caller also opens that fixture's page.
    "e2e/bun-plugins.ts",
    "e2e/render.ts",
    // Reads only the case lists the CI job writes to its temp directory.
    "e2e/helpers/bivium-cases.ts",
    // Lists the fixture folder for the sweeps, which name the pages they open
    // in `@depends-on-each`.
    "e2e/helpers/fixture-pages.ts",
    // The docs' cache pruner reads only the cache directory its caller
    // passes.
    "docs/scripts/cache-prune.ts",
    // Compiles nothing: it reads only the temporary sheets it writes.
    "tests/scripts/css-cache.test.ts",
  ],
  deadGlobs: [
    {
      file: "tests/scripts/strings.test.ts",
      glob: "docs/src/COMPONENT_API.json",
      reason:
        "build:docs writes it and git ignores it; named so a local rerun sees a rebuild",
    },
    {
      file: "tests/dts-value-exports.test.ts",
      glob: "src/index.d.ts",
      reason:
        "build:docs writes it and git ignores it; named so a local rerun sees a rebuild",
    },
  ],
  narrowers: [bunfigNarrower, cssNarrower],
} satisfies Config<"unit" | "e2e">;
