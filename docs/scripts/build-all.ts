/** Runs the docs build: what the site reads first, then the site. */
import fs from "node:fs";
import path from "node:path";
import { styleText } from "node:util";
import { dim, formatCount, formatSize, formatTime } from "./report.ts";

const DOCS = path.resolve(import.meta.dirname, "..");

/** What the root's scripts write, by the script that writes it. */
const REQUIRED = [
  { file: "docs/src/COMPONENT_API.json", script: "build:docs" },
  { file: "css/all.css", script: "build:css" },
];

function fail(message: string): never {
  console.error(
    `${styleText("red", "✗", { stream: process.stderr })} ${message}`,
  );
  process.exit(1);
}

/** Each script prints its own result, or its own error. */
async function run(script: string): Promise<void> {
  const child = Bun.spawn([process.execPath, `scripts/${script}`], {
    cwd: DOCS,
    stdio: ["inherit", "inherit", "inherit"],
  });
  if ((await child.exited) !== 0) fail(`scripts/${script} failed`);
}

for (const { file, script } of REQUIRED) {
  if (!fs.existsSync(path.join(DOCS, "..", file))) {
    fail(`${file} is missing: run \`bun run ${script}\` in the repo root`);
  }
}

// The index reads the API the first one writes.
await Promise.all([run("format-component-api.ts"), run("generate-sitemap.ts")]);
await run("index-docs.ts");
await run("generate-md-docs.ts");
await run("build.ts");

const DIST = path.join(DOCS, "dist");
const files = [...new Bun.Glob("**/*").scanSync(DIST)];
const size = files.reduce(
  (sum, file) => sum + fs.statSync(path.join(DIST, file)).size,
  0,
);
console.log(
  `\n${styleText("green", `✓ built in ${formatTime(performance.now())}`)}  ${dim(`docs/dist/ · ${formatCount(files.length, "file")} · ${formatSize(size)}`)}`,
);
