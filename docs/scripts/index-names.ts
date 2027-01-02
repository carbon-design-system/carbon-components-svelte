/** Writes what the search finds by name, and the pictures of the icons. */
import fs from "node:fs";
import path from "node:path";
import { COLOR_TOKENS, SPLIT_TOKENS } from "../../codemods/v0.114/maps.js";
import type { CompactPage } from "../src/search-index.ts";
import type { CompactName, CompactNames } from "../src/search-names.ts";
import { formatCount, logStep } from "./report.ts";

const API_PATH = "./src/COMPONENT_API.json";
const NAMES_PATH = "./src/SEARCH_NAMES.json";
const PICTURES_PATH = "./public/search-icons";
const ICONS_PATH = path.join(
  Bun.resolveSync("carbon-icons-svelte/lib/Add.svelte", import.meta.dir),
  "..",
);

const SVELTE_RE = /\.svelte$/;
const DRAWING_RE = /<title>\{title\}<\/title>\{\/if\}([\s\S]*)<\/svg>/;
const BETWEEN_TAGS_RE = />\s+</g;
const TYPE_IMPORT_RE = /import\("[^"]*"\)\./g;
const NOTE_RE = / \(.*$/;
const MAX_TYPE_LENGTH = 60;

type Member = { name: string; type?: string };
type Component = { moduleName: string; props: Member[]; events: Member[] };

function indexMembers(
  components: Component[],
  order: Map<string, number>,
  membersOf: (component: Component) => Member[],
  typeIndex: (type: string) => number,
): CompactName[] {
  const byName = new Map<string, { types: Set<string>; owners: number[] }>();
  for (const component of components) {
    const owner = order.get(component.moduleName);
    if (owner === undefined) continue;
    for (const { name, type = "" } of membersOf(component)) {
      let entry = byName.get(name);
      if (!entry) {
        entry = { types: new Set(), owners: [] };
        byName.set(name, entry);
      }
      entry.types.add(type.replace(TYPE_IMPORT_RE, ""));
      if (!entry.owners.includes(owner)) entry.owners.push(owner);
    }
  }
  return [...byName]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, { types, owners }]) => {
      const [type] = types;
      const shown = types.size === 1 && type && type.length <= MAX_TYPE_LENGTH;
      return [
        name,
        shown ? typeIndex(type) : -1,
        ...owners.sort((a, b) => a - b),
      ];
    });
}

/** A file that draws another icon is an old name, which has no drawing. */
function drawIcon(file: string): string | undefined {
  const source = fs.readFileSync(path.join(ICONS_PATH, file), "utf8");
  return DRAWING_RE.exec(source)?.[1].trim().replace(BETWEEN_TAGS_RE, "><");
}

export function indexNames(pages: CompactPage[]) {
  const api: { components: Component[] } = JSON.parse(
    fs.readFileSync(API_PATH, "utf8"),
  );

  const pageOf = new Map<string, string>();
  for (const [name] of pages) pageOf.set(name, name);
  for (const [name, , parts] of pages) {
    for (const part of parts.split(" ")) {
      if (part && !pageOf.has(part)) pageOf.set(part, name);
    }
  }

  // A component with a page of its own comes before the parts of others.
  const components = api.components
    .map(({ moduleName }) => moduleName)
    .filter((name) => pageOf.has(name))
    .sort(
      (a, b) =>
        Number(pageOf.get(a) !== a) - Number(pageOf.get(b) !== b) ||
        a.localeCompare(b),
    );
  const order = new Map(components.map((name, index) => [name, index]));

  const types: string[] = [];
  const typeIndex = (type: string) => {
    const index = types.indexOf(type);
    return index === -1 ? types.push(type) - 1 : index;
  };

  const renamed: Record<string, string[]> = {};
  for (const [name, targets] of Object.entries(COLOR_TOKENS)) {
    renamed[name] = [
      ...new Set(
        SPLIT_TOKENS[name]?.map((target) => target.replace(NOTE_RE, "")) ??
          Object.values(targets),
      ),
    ];
  }

  const pictures = new Map<string, Record<string, string>>();
  const icons: string[] = [];
  for (const file of fs.readdirSync(ICONS_PATH).sort()) {
    if (!SVELTE_RE.test(file)) continue;
    const drawing = drawIcon(file);
    if (!drawing) continue;
    const name = file.replace(SVELTE_RE, "");
    icons.push(name);
    const letter = name[0].toLowerCase();
    const drawn = pictures.get(letter) ?? {};
    drawn[name] = drawing;
    pictures.set(letter, drawn);
  }

  const names: CompactNames = {
    components,
    pages: Object.fromEntries(
      [...pageOf].filter(([name, page]) => order.has(name) && name !== page),
    ),
    types,
    props: indexMembers(api.components, order, (c) => c.props, typeIndex),
    events: indexMembers(
      api.components,
      order,
      (c) => c.events.map(({ name }) => ({ name })),
      typeIndex,
    ),
    icons: icons.join(" "),
    renamed,
  };
  fs.writeFileSync(NAMES_PATH, JSON.stringify(names));

  fs.rmSync(PICTURES_PATH, { recursive: true, force: true });
  fs.mkdirSync(PICTURES_PATH, { recursive: true });
  for (const [letter, drawn] of pictures) {
    fs.writeFileSync(
      path.join(PICTURES_PATH, `${letter}.json`),
      JSON.stringify(drawn),
    );
  }

  logStep(
    "Search names",
    `${formatCount(names.props.length + names.events.length, "name")} · ${formatCount(icons.length, "icon")}`,
  );
}
