import type { CarbonTheme } from "carbon-components-svelte/tokens";
import { ICON_WORDS } from "./icon-words";
import { isOneEditAway, type SearchDocument, SUBWORD_RE } from "./search";

/** A prop or an event: its name, its type or -1, and its components. */
export type CompactName = [name: string, type: number, ...components: number[]];

/** What `scripts/index-names.ts` writes. Numbers are places in a list. */
export type CompactNames = {
  components: string[];
  /** The page of each component that has none of its own. */
  pages: Record<string, string>;
  types: string[];
  props: CompactName[];
  events: CompactName[];
  /** Separated by spaces. */
  icons: string;
  /** Carbon v10 color tokens and what replaces each. */
  renamed: Record<string, string[]>;
};

export type SearchToken = {
  name: string;
  /** Its group on the tokens page. */
  group: string;
  /** A color in each theme. */
  colors?: Record<CarbonTheme, string>;
  /** What to show for a size or a type style. */
  value?: string;
  /** Its length in px, for `16px`. */
  px?: string;
};

export type NameHit = {
  id: string;
  text: string;
  detail: string;
  href?: string;
  /** The color to show beside a token. */
  color?: string;
  /** Whether it is an icon, which has no page. */
  isIcon?: boolean;
};

export type NameGroup = { label: string; hits: NameHit[] };

export type NameResults = {
  groups: NameGroup[];
  /** Whether the query means a name, so names come before the pages. */
  lead: boolean;
  /** Whether a name starts with the query, for when no page has it. */
  fits: boolean;
  /** The query without what is around a name, to mark the letters. */
  text: string;
};

/** How well a name fits, best first. */
const EXACT = 0;
const ALIAS = 1;
const START = 2;
const WORDS = 3;
const INSIDE = 4;
const TYPO = 5;
const MIN_INSIDE_LENGTH = 3;
const MIN_TYPO_LENGTH = 5;

const THEME_NAMES: Record<CarbonTheme, string> = {
  white: "White",
  g10: "Gray 10",
  g80: "Gray 80",
  g90: "Gray 90",
  g100: "Gray 100",
};

type Kind = "prop" | "event" | "token" | "icon";

const KIND_WORDS = new Map<string, Kind>([
  ["prop", "prop"],
  ["props", "prop"],
  ["event", "event"],
  ["events", "event"],
  ["token", "token"],
  ["tokens", "token"],
  ["icon", "icon"],
  ["icons", "icon"],
]);

const NAMES_SEPARATOR_RE = /[^\p{L}\p{N}]+/u;
const SPACE_RE = /\s+/;
const CODE_RE = /\p{Ll}\p{Lu}|[-:]/u;
const HEX_RE = /^#[\da-f]{3,6}$/i;
const LENGTH_RE = /^([\d.]+)(px|rem)$/i;
/** The import of an icon, which the search itself copies. */
const IMPORT_RE = /^import\s+(\w+)\s+from\s+["']carbon-icons-svelte\b.*$/;
/** `var(--cds-layer-01, #fff)` */
const VAR_RE = /^var\(\s*([^,)\s]+).*$/i;
/** `$carbon--spacing-05` is the Carbon v10 form. */
const CSS_RE = /^(?:--cds-|\$carbon--|\$)([\w-]+);?$/i;
const EVENT_RE = /^on:/i;
const BIND_RE = /^bind:/i;
/** `={ids}` and all after it. */
const VALUE_RE = /=\{.*$/;
const TAG_RE = /^<|\/?>$/g;

type Entry = { glued: string; words: string[] };

function subwords(text: string): string[] {
  return text
    .split(NAMES_SEPARATOR_RE)
    .flatMap((word) => word.match(SUBWORD_RE) ?? [])
    .map((word) => word.toLowerCase());
}

function toEntry(name: string): Entry {
  const words = subwords(name);
  return { glued: words.join(""), words };
}

/** One of the places above, or -1. */
function rank(entry: Entry, query: Entry): number {
  if (!query.glued) return -1;
  if (entry.glued === query.glued) return EXACT;
  if (entry.glued.startsWith(query.glued)) return START;
  if (query.words.every((word) => entry.words.some((w) => w.startsWith(word))))
    return WORDS;
  if (
    query.words.every(
      (word) => word.length >= MIN_INSIDE_LENGTH && entry.glued.includes(word),
    )
  )
    return INSIDE;
  return query.glued.length >= MIN_TYPO_LENGTH &&
    isOneEditAway(query.glued, entry.glued)
    ? TYPO
    : -1;
}

type Ranked<T> = { item: T; rank: number };

const isGood = (place: number) => place <= WORDS;
const bestOf = (ranked: Ranked<unknown>[]) =>
  Math.min(...ranked.map((hit) => hit.rank), Number.POSITIVE_INFINITY);

/** Once some names fit well, the ones that hardly do only get in the way. */
function dropPoor<T>(ranked: Ranked<T>[]): Ranked<T>[] {
  const best = bestOf(ranked);
  if (isGood(best)) return ranked.filter((hit) => isGood(hit.rank));
  return ranked.filter((hit) => hit.rank === best);
}

/** `#FFF` to `#ffffff`, and a part of a color as it is. */
function findColors(query: string, tokens: SearchToken[]) {
  const typed = query.toLowerCase();
  const whole =
    typed.length === 4
      ? typed.replace(/[\da-f]/g, (digit) => digit + digit)
      : typed;
  const findWith = (matches: (color: string) => boolean) =>
    tokens.flatMap((token) => {
      const themes = (
        Object.entries(token.colors ?? {}) as [CarbonTheme, string][]
      ).filter(([, color]) => matches(color.toLowerCase()));
      return themes.length > 0 ? [{ token, themes }] : [];
    });
  const exact = findWith((color) => color === whole);
  return exact.length > 0
    ? exact
    : findWith((color) => color.startsWith(typed));
}

/** Whether a page has a word of the query, and not only one like it. */
function hasWord(pages: SearchDocument[], query: string): boolean {
  const words = subwords(query).filter((word) => word.length > 1);
  return pages.some(({ text, description, summary, components, keywords }) => {
    const said = [text, description, summary, components, keywords]
      .join(" ")
      .toLowerCase();
    return words.some((word) => said.includes(word));
  });
}

/** Whether the names go above the pages, so Enter opens a name. */
export function isNameFirst(
  { lead, fits }: NameResults,
  pages: SearchDocument[],
  query: string,
): boolean {
  return lead || (fits && !hasWord(pages, query));
}

export function createNameSearch(names: CompactNames, tokens: SearchToken[]) {
  const toMembers = (list: CompactName[], kind: "prop" | "event") =>
    list.map(([name, type, ...owners]) => ({
      kind,
      name,
      type: names.types[type] ?? "",
      owners,
      entry: toEntry(name),
    }));
  const members = [
    ...toMembers(names.props, "prop"),
    ...toMembers(names.events, "event"),
  ];
  const tokenEntries = tokens.map((token) => toEntry(token.name));
  const icons = names.icons.split(" ").map((name) => ({
    name,
    entry: toEntry(name),
  }));
  // Maps, as an object also has a `constructor`.
  const renamed = new Map(Object.entries(names.renamed));
  const iconWords = new Map(Object.entries(ICON_WORDS));
  const componentByName = new Map(
    names.components.map((name, index) => [name.toLowerCase(), index]),
  );

  function toMemberHit(
    { kind, name, type, owners }: (typeof members)[number],
    component: number | undefined,
  ): NameHit {
    const sorted =
      component === undefined
        ? owners
        : [component, ...owners.filter((owner) => owner !== component)];
    const [first, second] = sorted.map((owner) => names.components[owner]);
    const rest = sorted.length - 2;
    let where = first;
    if (rest === 0) where = `${first} and ${second}`;
    else if (rest > 0) where = `${first}, ${second} and ${rest} more`;
    return {
      id: `${kind}-${name}`,
      text: kind === "event" ? `on:${name}` : name,
      detail: type ? `${where} · ${type}` : where,
      href: `/components/${names.pages[first] ?? first}#component-api`,
    };
  }

  function toTokenHit(
    token: SearchToken,
    theme: CarbonTheme,
    oldName = "",
  ): NameHit {
    const value = token.colors?.[theme] ?? token.value ?? "";
    return {
      id: `token-${token.name}`,
      text: token.name,
      detail: oldName ? `was ${oldName} · ${value}` : value,
      href: `/tokens#${token.group}`,
      color: token.colors?.[theme],
    };
  }

  function findByColor(query: string, theme: CarbonTheme): NameHit[] {
    return findColors(query, tokens)
      .map(({ token, themes }) => {
        const [, color] = themes.find(([name]) => name === theme) ?? themes[0];
        const same = themes.filter(([, other]) => other === color);
        const where =
          same.length === Object.keys(THEME_NAMES).length
            ? "all themes"
            : same.map(([name]) => THEME_NAMES[name]).join(", ");
        return {
          inTheme: same.some(([name]) => name === theme),
          hit: {
            ...toTokenHit(token, theme),
            detail: `${color} in ${where}`,
            color,
          },
        };
      })
      .sort((a, b) => Number(b.inTheme) - Number(a.inTheme))
      .map(({ hit }) => hit);
  }

  function findByLength(query: string): SearchToken[] {
    const [, number, unit] = LENGTH_RE.exec(query) ?? [];
    if (!number) return [];
    const px = Number(number) * (unit.toLowerCase() === "rem" ? 16 : 1);
    return tokens.filter((token) => token.px === `${px}px`);
  }

  /** `data table` is one component, and words around it look for the rest. */
  function takeComponent(words: string[]) {
    for (let length = Math.min(3, words.length - 1); length > 0; length--) {
      for (let start = 0; start + length <= words.length; start++) {
        const component = componentByName.get(
          words
            .slice(start, start + length)
            .join("")
            .toLowerCase(),
        );
        if (component !== undefined) {
          return {
            component,
            rest: [...words.slice(0, start), ...words.slice(start + length)],
          };
        }
      }
    }
    return { component: undefined, rest: words };
  }

  function takeKind(words: string[]) {
    if (words.length < 2) return { kind: undefined, rest: words };
    const last = KIND_WORDS.get((words.at(-1) ?? "").toLowerCase());
    if (last) return { kind: last, rest: words.slice(0, -1) };
    const first = KIND_WORDS.get(words[0].toLowerCase());
    return first
      ? { kind: first, rest: words.slice(1) }
      : { kind: undefined, rest: words };
  }

  return function searchNames(value: string, theme: CarbonTheme): NameResults {
    const hasValue = VALUE_RE.test(value);
    const typed = value
      .trim()
      .replace(IMPORT_RE, "$1")
      .replace(VAR_RE, "$1")
      .replace(VALUE_RE, "");
    const none: NameResults = {
      groups: [],
      lead: false,
      fits: false,
      text: typed,
    };
    if (typed.length < 2) return none;

    if (typed.startsWith("#")) {
      const hits = HEX_RE.test(typed) ? findByColor(typed, theme) : [];
      if (hits.length === 0) return none;
      return { ...none, groups: [{ label: "Tokens", hits }], lead: true };
    }
    const sized = findByLength(typed);
    if (sized.length > 0) {
      const hits = sized.map((token) => toTokenHit(token, theme));
      return { ...none, groups: [{ label: "Tokens", hits }], lead: true };
    }

    const { kind: word, rest: said } = takeKind(typed.split(SPACE_RE));
    const isCss = said.some((part) => CSS_RE.test(part));
    const isEvent = said.some((part) => EVENT_RE.test(part));
    const isProp =
      !isEvent && (hasValue || said.some((part) => BIND_RE.test(part)));
    const isImport = IMPORT_RE.test(value.trim());
    let kind = word;
    if (isImport) kind = "icon";
    else if (isCss) kind = "token";
    else if (isEvent) kind = "event";
    else if (isProp) kind = "prop";
    const words = said
      .map((part) =>
        part
          .replace(CSS_RE, "$1")
          .replace(EVENT_RE, "")
          .replace(BIND_RE, "")
          .replace(TAG_RE, ""),
      )
      .filter(Boolean);
    const text = words.join(" ");
    const query = toEntry(text);
    const narrowed = takeComponent(words);
    const restText = narrowed.rest.join(" ");
    const restQuery = toEntry(restText);

    let component = narrowed.component;
    const findMembers = () => {
      const fitting = members.filter((m) => !kind || m.kind === kind);
      if (component !== undefined) {
        const owner = component;
        const own = fitting
          .filter((member) => member.owners.includes(owner))
          .map((item) => ({ item, rank: rank(item.entry, restQuery) }))
          .filter((hit) => hit.rank !== -1 && isGood(hit.rank));
        if (own.length > 0) return own;
        component = undefined;
      }
      return fitting
        .map((item) => ({ item, rank: rank(item.entry, query) }))
        .filter((hit) => hit.rank !== -1);
    };
    const wants = (...kinds: Kind[]) => !kind || kinds.includes(kind);

    const foundMembers = wants("prop", "event")
      ? findMembers().sort(
          (a, b) =>
            a.rank - b.rank ||
            a.item.name.length - b.item.name.length ||
            a.item.name.localeCompare(b.item.name),
        )
      : [];

    const replaced = renamed.get(text.toLowerCase()) ?? [];
    const foundTokens = wants("token")
      ? tokens
          .map((item, index) => ({
            item,
            rank: replaced.includes(item.name)
              ? ALIAS
              : rank(tokenEntries[index], query),
          }))
          .filter((hit) => hit.rank !== -1)
          .sort((a, b) => a.rank - b.rank)
      : [];

    const meant = iconWords.get(query.glued) ?? [];
    const foundIcons = wants("icon")
      ? icons
          .map((item) => ({
            item,
            rank: meant.includes(item.name) ? ALIAS : rank(item.entry, query),
          }))
          .filter((hit) => hit.rank !== -1)
          .sort(
            (a, b) =>
              a.rank - b.rank ||
              (a.rank === ALIAS
                ? meant.indexOf(a.item.name) - meant.indexOf(b.item.name)
                : a.item.name.length - b.item.name.length) ||
              a.item.name.localeCompare(b.item.name),
          )
      : [];

    const found = [
      {
        label: "Props and events",
        best: bestOf(foundMembers),
        hits: dropPoor(foundMembers).map(({ item }) =>
          toMemberHit(item, component),
        ),
      },
      {
        label: "Tokens",
        best: bestOf(foundTokens),
        hits: dropPoor(foundTokens).map(({ item, rank: place }) =>
          toTokenHit(item, theme, place === ALIAS ? text : ""),
        ),
      },
      {
        label: "Icons",
        best: bestOf(foundIcons),
        hits: dropPoor(foundIcons).map(({ item }): NameHit => ({
          id: `icon-${item.name}`,
          text: item.name,
          detail: "",
          isIcon: true,
        })),
      },
    ].filter((group) => group.hits.length > 0);
    const best = Math.min(...found.map((group) => group.best));

    const isComponent = componentByName.has(words.join("").toLowerCase());
    const isCode = CODE_RE.test(component === undefined ? text : restText);
    const isNarrowedCode = component !== undefined && isCode && isGood(best);
    const lead =
      found.length > 0 &&
      (isImport ||
        isCss ||
        isEvent ||
        isProp ||
        isNarrowedCode ||
        (!isComponent &&
          ((word !== undefined && isGood(best)) || (isCode && best <= ALIAS))));

    return {
      groups: found
        .filter((group) => isGood(group.best) || !isGood(best))
        .sort((a, b) => a.best - b.best),
      lead,
      fits: best <= START,
      text,
    };
  };
}
