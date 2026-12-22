/**
 * Prints what the build wrote: what every page loads, the pages that add
 * the most to it, and `dist/` by file type.
 */
import fs from "node:fs";
import path from "node:path";
import type { BuildOutput } from "bun";
import { FRAMED_PREFIX } from "../src/routes.ts";
import { loadedChunks, readOutputs } from "./metafile.ts";
import { formatCount, logSizes, type SizeRow } from "./report.ts";

const HEAVIEST = 5;
const SHEET_LINK = /<link rel="stylesheet" crossorigin href="\/([^"]+\.css)">/g;

const FILE_TYPES: Record<string, string> = {
  ".js": "JavaScript",
  ".css": "CSS",
  ".woff2": "Fonts",
  ".md": "Markdown",
  ".txt": "Text",
};

export function logDist(options: {
  result: BuildOutput;
  outdir: string;
  /** What the modules below are relative to. */
  repo: string;
  /** The module the router imports for each route. */
  routes: Record<string, string>;
  /** The modules every page loads. */
  shell: string[];
  /** The theme sheet, which a script links, so the page's HTML doesn't. */
  carbonSheet: string;
}): void {
  const { result, outdir, repo, routes, shell, carbonSheet } = options;
  const outputs = readOutputs(result);
  const chunkOf = new Map<string, string>();
  for (const [chunk, { entryPoint }] of outputs) {
    if (entryPoint && chunk.endsWith(".js")) {
      chunkOf.set(path.resolve(entryPoint), chunk);
    }
  }
  const chunksOf = (module: string) => {
    const chunk = chunkOf.get(path.resolve(repo, module));
    if (!chunk) throw new Error(`The build has no chunk for ${module}`);
    return loadedChunks(outputs, chunk);
  };

  const sizeOf = (file: string) => fs.statSync(path.join(outdir, file)).size;
  const measure = (name: string, files: string[]): SizeRow => ({
    name,
    size: files.reduce((sum, file) => sum + sizeOf(file), 0),
    gzip: files.reduce(
      (sum, file) =>
        sum + Bun.gzipSync(fs.readFileSync(path.join(outdir, file))).byteLength,
      0,
    ),
  });

  const shared = new Set(shell.flatMap((module) => [...chunksOf(module)]));
  const html = fs.readFileSync(path.join(outdir, "index.html"), "utf8");
  const sheets = [
    carbonSheet,
    ...Array.from(html.matchAll(SHEET_LINK), ([, href]) => href),
  ];
  const pages = Object.entries(routes)
    .filter(([route]) => !route.startsWith(FRAMED_PREFIX))
    .map(([route, module]) => {
      const files = [...chunksOf(module)].filter((file) => !shared.has(file));
      return {
        route,
        files,
        size: files.reduce((sum, file) => sum + sizeOf(file), 0),
      };
    })
    .sort((a, b) => b.size - a.size);

  const types = new Map<string, { files: number; size: number }>();
  const total = { files: 0, size: 0 };
  for (const file of new Bun.Glob("**/*").scanSync(outdir)) {
    const type = FILE_TYPES[path.extname(file)] ?? "Other";
    const entry = types.get(type) ?? { files: 0, size: 0 };
    const size = sizeOf(file);
    for (const sum of [entry, total]) {
      sum.files++;
      sum.size += size;
    }
    types.set(type, entry);
  }

  logSizes([
    {
      title: "Every page loads",
      rows: [
        measure("HTML", ["index.html"]),
        measure(`CSS, ${formatCount(sheets.length, "file")}`, sheets),
        measure(`JavaScript, ${formatCount(shared.size, "file")}`, [...shared]),
      ],
    },
    {
      title: `Heaviest of ${formatCount(pages.length, "page")}, on top of that`,
      rows: pages
        .slice(0, HEAVIEST)
        .map(({ route, files }) => measure(route, files)),
    },
    {
      title: `dist/, ${formatCount(total.files, "file")}`,
      rows: [
        ...[...types]
          .sort(([, a], [, b]) => b.size - a.size)
          .map(([type, { files, size }]) => ({
            name: `${type}, ${formatCount(files, "file")}`,
            size,
          })),
        { name: "Total", size: total.size },
      ],
    },
  ]);
}
