/**
 * A theme sheet per framed page, trimmed to the classes its examples can
 * render.
 *
 * Each framed example renders in an iframe, which parses its own copy of
 * the theme sheet: the full one is 1 MB, of which an example uses a few
 * percent, and DataTable's page holds about 50 iframes. A selector stays
 * when every `bx--` class it needs is in the code the page's examples
 * load, whole or as the start of a template (`bx--btn--${kind}`).
 *
 * The examples of one page share a sheet, so their iframes download it
 * once.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { BuildOutput } from "bun";
import { createSheetFilter } from "./filter-sheet.ts";

type Metafile = {
  outputs: Record<
    string,
    {
      entryPoint?: string;
      imports: { path: string; kind: string }[];
    }
  >;
};

const FRAMED_ENTRY =
  /[\\/]src[\\/]pages[\\/]framed[\\/]([^\\/]+)[\\/][^\\/]+\.svelte$/;
const CLASS_TOKEN = /bx--[\w-]+/g;

export type FramedSheets = {
  /** Root-relative, ending in `/`: a page links `<dir><Page>.css`. */
  dir: string;
};

export function writeFramedSheets(options: {
  result: BuildOutput;
  outdir: string;
  repo: string;
  /** The theme sheet to trim, with its Plex URLs already rewritten. */
  carbonCss: string;
  /**
   * Sheets every page needs as they are, appended to each page's, so an
   * iframe loads one sheet.
   */
  shared: string;
}): FramedSheets {
  const { result, outdir, repo, carbonCss, shared } = options;
  const metafile = result.metafile as unknown as Metafile;
  const outputs = new Map(
    Object.entries(metafile.outputs).map(([key, output]) => [
      key.replace(/^\.\//, ""),
      output,
    ]),
  );
  const cwd = process.cwd();
  const library = `${path.join(repo, "src")}${path.sep}`;

  // A lazy import into the library, such as a component's lazily loaded
  // part, can render Carbon in the example; one into the docs leads to the
  // framed shell, which reaches every page.
  const isLibrary = (chunk: string) => {
    const entry = outputs.get(chunk)?.entryPoint;
    return entry !== undefined && path.resolve(cwd, entry).startsWith(library);
  };

  // Every chunk an example can load: static imports, and lazy ones into
  // the library.
  const reachable = (start: string, seen: Set<string>) => {
    const stack = [start];
    while (stack.length > 0) {
      const chunk = stack.pop() as string;
      if (seen.has(chunk)) continue;
      seen.add(chunk);
      for (const { path: next, kind } of outputs.get(chunk)?.imports ?? []) {
        const target = next.replace(/^\.\//, "");
        if (!target.endsWith(".js")) continue;
        if (kind === "import-statement" || isLibrary(target))
          stack.push(target);
      }
    }
  };

  const pages = new Map<string, Set<string>>();
  for (const [key, output] of outputs) {
    if (!output.entryPoint || !key.endsWith(".js")) continue;
    const page = FRAMED_ENTRY.exec(path.resolve(cwd, output.entryPoint))?.[1];
    if (!page) continue;
    const chunks = pages.get(page) ?? new Set<string>();
    reachable(key, chunks);
    pages.set(page, chunks);
  }

  const tokensByChunk = new Map<string, string[]>();
  const tokensOf = (chunk: string) => {
    let tokens = tokensByChunk.get(chunk);
    if (!tokens) {
      const code = fs.readFileSync(path.join(outdir, chunk), "utf8");
      tokens = [...new Set(Array.from(code.matchAll(CLASS_TOKEN), ([t]) => t))];
      tokensByChunk.set(chunk, tokens);
    }
    return tokens;
  };
  const filter = createSheetFilter(carbonCss);
  const sheets = [...pages]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([page, chunks]) => ({
      page,
      css: `${filter(new Set([...chunks].flatMap(tokensOf)))}\n${shared}`,
    }));

  // Named by what they hold, as hashed assets are: production caches
  // /assets/ for a year.
  const hash = createHash("sha256");
  for (const { page, css } of sheets) hash.update(`${page}\0${css}\0`);
  const dir = `assets/framed-${hash.digest("hex").slice(0, 8)}/`;
  fs.mkdirSync(path.join(outdir, dir), { recursive: true });
  for (const { page, css } of sheets) {
    fs.writeFileSync(path.join(outdir, dir, `${page}.css`), css);
  }
  return { dir: `/${dir}` };
}
