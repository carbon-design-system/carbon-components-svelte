import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const LIBRARY = "carbon-components-svelte";

const IMPORT_RE =
  /\bimport\s+(?!type\b)(?:(\w+)|\{([^}]*)\})\s+from\s+["'](carbon-(?:components|icons|pictograms)-svelte)(\/[^"']+)?["']/g;
const ICON_FILE_RE = /^\/lib\/(\w+)\.svelte$/;
const MODULE_SCRIPT_RE =
  /<script\b[^>]*\b(?:context="module"|module)[^>]*>([\s\S]*?)<\/script>/;
const ALIAS_RE = /\s+as\s+/;

const { exports: entries } = JSON.parse(
  fs.readFileSync(path.join(ROOT, "package.json"), "utf8"),
) as { exports: Record<string, { svelte?: string; import?: string }> };

const transpiler = new Bun.Transpiler({ loader: "js" });
const exportsByEntry = new Map<string, Set<string>>();

/** What an entry of the library exports: `.`, `./viz` or a file in `./src`. */
export function libraryExports(entry: string): Set<string> {
  const known = exportsByEntry.get(entry);
  if (known) return known;
  const file = entries[entry]?.svelte ?? entries[entry]?.import ?? entry;
  let names = new Set<string>();
  if (fs.statSync(path.join(ROOT, file), { throwIfNoEntry: false })?.isFile()) {
    const code = fs.readFileSync(path.join(ROOT, file), "utf8");
    names = new Set(
      file.endsWith(".svelte")
        ? transpiler.scan(MODULE_SCRIPT_RE.exec(code)?.[1] ?? "").exports
        : transpiler.scan(code).exports,
    );
  }
  exportsByEntry.set(entry, names);
  return names;
}

/** The names in a package that has one component per file. */
const filesNextTo = (file: string) =>
  new Set(
    fs
      .readdirSync(path.dirname(Bun.resolveSync(file, import.meta.dir)))
      .filter((name) => name.endsWith(".svelte"))
      .map((name) => path.basename(name, ".svelte")),
  );
const iconFiles = new Map([
  [
    "carbon-pictograms-svelte",
    filesNextTo("carbon-pictograms-svelte/lib/Robot.svelte"),
  ],
  ["carbon-icons-svelte", filesNextTo("carbon-icons-svelte/lib/Add.svelte")],
]);

/** Where to import each icon and pictogram from. An icon wins a shared name. */
export const iconPackages = new Map(
  [...iconFiles].flatMap(([pkg, names]) =>
    [...names].map((name) => [name, `${pkg}/lib`]),
  ),
);

const CODE_RE = /^( *)(`{3,})[\s\S]*?^\1\2|(`+)[^`][\s\S]*?\3/gm;
const COMPONENT_TAG_RE = /(?<!\w)<([A-Z]\w*)\b/g;

/** Tags in a page's prose that no package has, such as a docs component. */
export function unknownTags(markdown: string): string[] {
  return [...markdown.replace(CODE_RE, "").matchAll(COMPONENT_TAG_RE)]
    .map(([, name]) => name)
    .filter(
      (name) =>
        !libraryExports(".").has(name) &&
        !libraryExports("./viz").has(name) &&
        !iconPackages.has(name),
    );
}

/** The imports of a page's code samples that their package doesn't have. */
export function missingImports(markdown: string): string[] {
  const missing: string[] = [];
  for (const [, , list, pkg, subpath = ""] of markdown.matchAll(IMPORT_RE)) {
    const icon = ICON_FILE_RE.exec(subpath)?.[1];
    const names = icon
      ? [icon]
      : (list ?? "")
          .split(",")
          .map((name) => name.trim().split(ALIAS_RE)[0])
          .filter((name) => name && !name.startsWith("type "));
    for (const name of names) {
      const exists =
        pkg === LIBRARY
          ? libraryExports(`.${subpath}`).has(name)
          : iconFiles.get(pkg)?.has(name);
      if (!exists) missing.push(`${name} from "${pkg}${subpath}"`);
    }
  }
  return missing;
}
