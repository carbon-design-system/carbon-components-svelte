/**
 * Fails when the npm tarball would ship anything outside the expected set
 * (see scripts/lib/package-contents.ts). Runs in CI and before `npm publish`.
 * `--release` also fails when build outputs (css, types) are missing; pass it
 * only after `release:build`.
 *
 *   bun scripts/check-package-contents.ts [--release]
 */
import { $ } from "bun";
import {
  packageContentProblems,
  type PackedFile,
} from "./lib/package-contents";

const BUILT_CSS = /^css\/[^/]+\.css$/;

const [pack] = (await $`npm pack --dry-run --json --ignore-scripts`
  .quiet()
  .json()) as [{ files: PackedFile[]; unpackedSize: number; size: number }];

const isRelease = process.argv.includes("--release");

// CSS from an earlier local build would count next to the doc comments that
// only a release strips, which together exceed the budget.
const builtCss = isRelease
  ? []
  : pack.files.filter(({ path }) => BUILT_CSS.test(path));
const size = builtCss.reduce((sum, file) => sum - file.size, pack.unpackedSize);

const problems = packageContentProblems(pack.files, size, undefined, {
  requireBuilt: isRelease,
});

console.log(
  `[check-package-contents] ${pack.files.length} files, ${size} B unpacked, ${pack.size} B packed`,
);

if (problems.length > 0) {
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
