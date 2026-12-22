/** Prints what pages share, and the pages that add the most to it. */
import fs from "node:fs";
import path from "node:path";
import type { BuildOutput } from "bun";
import { FRAMED_PREFIX } from "../src/routes.ts";
import { loadedChunks, readOutputs } from "./metafile.ts";
import { formatCount, logSizes, type SizeRow } from "./report.ts";

const COMPONENT_PREFIX = "/components/";
/**
 * Gzipped bytes a page may load beyond what all pages share, before its size
 * prints as a warning.
 */
const LARGE_PAGE = 250_000;
const SHEET_LINK = /<link rel="stylesheet" crossorigin href="\/([^"]+\.css)">/g;

function byGzip(a: SizeRow, b: SizeRow): number {
  return b.gzip - a.gzip;
}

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

  const sizes = new Map<string, { size: number; gzip: number }>();
  const sizeOf = (file: string) => {
    let sizesOfFile = sizes.get(file);
    if (!sizesOfFile) {
      const content = fs.readFileSync(path.join(outdir, file));
      sizesOfFile = {
        size: content.byteLength,
        gzip: Bun.gzipSync(content).byteLength,
      };
      sizes.set(file, sizesOfFile);
    }
    return sizesOfFile;
  };
  const measure = (files: string[]) => {
    const total = { size: 0, gzip: 0 };
    for (const file of files) {
      const { size, gzip } = sizeOf(file);
      total.size += size;
      total.gzip += gzip;
    }
    return total;
  };

  const shared = new Set(shell.flatMap((module) => [...chunksOf(module)]));
  const html = fs.readFileSync(path.join(outdir, "index.html"), "utf8");
  const sheets = [
    carbonSheet,
    ...Array.from(html.matchAll(SHEET_LINK), ([, href]) => href),
  ];
  const pages = Object.entries(routes)
    .filter(([route]) => !route.startsWith(FRAMED_PREFIX))
    .map(([route, module]) => ({
      route,
      files: chunksOf(module).difference(shared),
    }));
  const componentPages = pages.filter(({ route }) =>
    route.startsWith(COMPONENT_PREFIX),
  );
  const otherPages = pages.filter((page) => !componentPages.includes(page));
  const layout = componentPages
    .map(({ files }) => files)
    .reduce((common, files) => common.intersection(files));

  const largest = (
    title: string,
    group: typeof pages,
    count: number,
    counted: Set<string> = new Set(),
  ) => ({
    title,
    note: `${count} of ${group.length}, without the shared files`,
    rows: group
      .map(({ route, files }): SizeRow => ({
        name: route,
        type: "js",
        ...measure([...files.difference(counted)]),
        large: measure([...files]).gzip > LARGE_PAGE,
      }))
      .sort(byGzip)
      .slice(0, count),
  });

  logSizes([
    {
      title: "Shared by all pages",
      rows: [
        { name: "HTML", type: "html" as const, ...measure(["index.html"]) },
        {
          name: "CSS",
          note: formatCount(sheets.length, "file"),
          type: "css" as const,
          ...measure(sheets),
        },
        {
          name: "JavaScript",
          note: formatCount(shared.size, "file"),
          type: "js" as const,
          ...measure([...shared]),
        },
      ].sort(byGzip),
    },
    {
      title: "Shared by component pages",
      rows: [
        {
          name: "JavaScript",
          note: formatCount(layout.size, "file"),
          type: "js",
          ...measure([...layout]),
        },
      ],
    },
    largest("Largest component pages", componentPages, 10, layout),
    largest("Largest other pages", otherPages, 3),
  ]);
}
