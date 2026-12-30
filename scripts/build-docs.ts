import { rm } from "node:fs/promises";
import { $ } from "bun";
import { sveld } from "sveld";

const API_FILE = "docs/src/COMPONENT_API.json";
const VIZ_API_FILE = "docs/src/.COMPONENT_API_VIZ.json";
const BOUNDARY_API_FILE = "docs/src/.COMPONENT_API_BOUNDARY.json";

const SVELD_OPTIONS = {
  // Parse each `@example`'s markup, so a broken one fails static-checks
  // instead of reaching editor hovers and the API docs.
  checkExamples: "syntax" as const,
  glob: true,
  json: true,
  jsonOptions: {
    outFile: API_FILE,
  },
  typesOptions: {
    outDir: "src",
  },
  diagnostics: {
    ignore: [
      // Each narrows the prop it inherits on purpose. ChatButton and its
      // skeleton take Carbon's ChatButton kinds and sizes, not Button's.
      {
        code: "sveld/extend-props-override",
        component: "./SkeletonIcon/SkeletonIcon.svelte",
        name: "size",
      },
      {
        code: "sveld/extend-props-override",
        component: "./UIShell/HeaderGlobalAction.svelte",
        name: "ref",
      },
      {
        code: "sveld/extend-props-override",
        component: "./Chat/ChatButton.svelte",
        name: "kind",
      },
      {
        code: "sveld/extend-props-override",
        component: "./Chat/ChatButton.svelte",
        name: "size",
      },
      {
        code: "sveld/extend-props-override",
        component: "./Chat/ChatButtonSkeleton.svelte",
        name: "size",
      },
      // Its ids are paths, and its folders are nodes.
      {
        code: "sveld/extend-props-override",
        component: "./FileTree/FileTree.svelte",
      },
    ],
  },
};

// `carbon-components-svelte/viz` is a barrel of its own, so it needs its own
// `index.d.ts`.
const SVELD_VIZ_OPTIONS = {
  checkExamples: "syntax" as const,
  entry: "src/viz/index.js",
  glob: true,
  json: true,
  jsonOptions: {
    outFile: VIZ_API_FILE,
  },
  typesOptions: {
    outDir: "src/viz",
  },
};

// `carbon-components-svelte/boundary` needs Svelte 5, so its components stay
// out of the root barrel. The first pass already wrote their types.
const SVELD_BOUNDARY_OPTIONS = {
  checkExamples: "syntax" as const,
  entry: "src/ErrorBoundary/index.js",
  types: false,
  json: true,
  jsonOptions: {
    outFile: BOUNDARY_API_FILE,
  },
};

type ComponentApi = {
  total: number;
  components: { moduleName: string }[];
};

/** Adds a subpath's components to the one API file the docs read. */
async function mergeApi(file: string, entry: string) {
  const api: ComponentApi = await Bun.file(API_FILE).json();
  const extra: ComponentApi = await Bun.file(file).json();
  await rm(file);

  const names = new Set(api.components.map((c) => c.moduleName));
  const clash = extra.components.find((c) => names.has(c.moduleName));
  if (clash) {
    throw new Error(
      `[build-docs] ${clash.moduleName} is exported from both src/index.js and ${entry}`,
    );
  }

  api.components = [...api.components, ...extra.components].sort((a, b) =>
    a.moduleName.localeCompare(b.moduleName),
  );
  api.total = api.components.length;
  await Bun.write(API_FILE, `${JSON.stringify(api, null, 2)}\n`);
}

console.time("[build-docs]");

await $`rm -f src/index.d.ts src/viz/index.d.ts && find src -name "*.svelte.d.ts" -delete`;
// `strict` fails the build on any sveld diagnostic, like a type that fell
// back to `any` or a JSDoc tag with nothing to attach to. CI's test jobs
// pass `--no-strict` because they only need the types; static-checks is the
// one job a diagnostic fails.
const strict = !process.argv.includes("--no-strict");
// In GitHub Actions, each diagnostic is also an annotation on its line in
// the PR diff.
const format = process.env.GITHUB_ACTIONS ? "github" : "text";
const { exitCode } = await sveld({ ...SVELD_OPTIONS, strict, format });
const viz = await sveld({ ...SVELD_VIZ_OPTIONS, strict, format });
await mergeApi(VIZ_API_FILE, SVELD_VIZ_OPTIONS.entry);
const boundary = await sveld({ ...SVELD_BOUNDARY_OPTIONS, strict, format });
await mergeApi(BOUNDARY_API_FILE, SVELD_BOUNDARY_OPTIONS.entry);

console.timeEnd("[build-docs]");
process.exitCode = exitCode || viz.exitCode || boundary.exitCode;
