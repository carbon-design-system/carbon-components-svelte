import type {
  createTheme,
  CreateThemeOptions,
  ThemeWarning,
  ThemeWords,
} from "carbon-components-svelte/src/Theme/create-theme.js";
import type { CarbonTheme } from "carbon-components-svelte/tokens";
import { colorTokens, componentTokens } from "carbon-components-svelte/tokens";
import {
  type FontKey,
  fonts,
  type Look,
  type LookKey,
  looks,
} from "./theme-looks";
import {
  colorGroups,
  componentGroups,
  scaleGroups,
  typeGroups,
} from "./token-reference";

/** Token values keyed by token name, such as `layer-01`. */
type Tokens = Partial<Record<string, string>>;

export type ShapeKey = Exclude<keyof ThemeWords, "font" | "gap">;

type Shape = {
  key: ShapeKey;
  label: string;
  words: string[];
  /** What a word stands for when `createTheme` has no such word. */
  values?: Record<string, object>;
};

/**
 * The words of `createTheme`, today's look first. The first one stays out of
 * the options and of a link.
 */
export const shapes: Shape[] = [
  {
    key: "corners",
    label: "Corners",
    words: ["square", "soft", "round", "pill", "squircle", "cut"],
  },
  { key: "size", label: "Size", words: ["usual", "compact", "roomy"] },
  {
    key: "depth",
    label: "Depth",
    words: ["filled", "flat", "lines", "raised"],
  },
  {
    key: "fields",
    label: "Fields",
    words: ["filled", "outlined", "underlined"],
  },
  {
    key: "buttons",
    label: "Buttons",
    words: ["spread", "centered", "icon-first"],
  },
  { key: "table", label: "Table rows", words: ["lines", "open"] },
  {
    key: "chart",
    label: "Chart bars",
    words: ["flat", "round", "glossy"],
    values: {
      round: { radius: 4 },
      glossy: {
        radius: 3,
        edge: "color-mix(in srgb, currentcolor 70%, #000000)",
        shadow: "inset 0 1px 0 #ffffff80",
        sheen: "linear-gradient(180deg, #ffffff40 0%, #ffffff00 100%)",
      },
    },
  },
  { key: "tabs", label: "Tabs", words: ["line", "fill"] },
  { key: "switcher", label: "Switcher", words: ["inverse", "brand"] },
  { key: "choices", label: "Checked", words: ["neutral", "brand"] },
  { key: "tags", label: "Tags", words: ["filled", "outlined"] },
  { key: "notifications", label: "Notifications", words: ["bar"] },
  { key: "progress", label: "Progress and sliders", words: ["flat"] },
  { key: "header", label: "Header", words: ["page", "brand", "dark"] },
  { key: "motion", label: "Motion", words: ["quick", "soft", "none"] },
  { key: "surfaces", label: "Surfaces", words: ["plain"] },
];

const isLight = (theme: CarbonTheme) => theme === "white" || theme === "g10";

function lookOptions(
  look: LookKey | "",
  theme: CarbonTheme = "white",
): Partial<CreateThemeOptions> {
  if (!look) return {};
  const { options, dark }: Look = looks[look];
  return isLight(theme) ? options : (dark ?? options);
}

/** The words of a control. `look` is what the look sets itself. */
export const wordsOf = ({ key, words }: Shape, look: LookKey | "") =>
  typeof lookOptions(look)[key] === "object" ? ["look", ...words] : words;

/** What the controls hold. A color can be half typed. */
export type BuilderState = {
  theme: CarbonTheme;
  brand: string;
  neutral: string;
  mark: string;
  font: FontKey;
  heading: FontKey;
  look: LookKey | "";
  shape: Record<ShapeKey, string>;
  overrides: Tokens;
};

const shapeOf = (look: LookKey | "") =>
  Object.fromEntries(
    shapes.map((shape) => {
      const own = lookOptions(look)[shape.key];
      return [
        shape.key,
        typeof own === "string" ? own : wordsOf(shape, look)[0],
      ];
    }),
  ) as BuilderState["shape"];

export const carbon: BuilderState = {
  theme: "white",
  brand: "#0f62fe",
  neutral: "",
  mark: "",
  font: "sans",
  heading: "sans",
  look: "",
  shape: shapeOf(""),
  overrides: {},
};

/** Themes to start from. */
export const presets: { name: string; state: BuilderState }[] = [
  { name: "Carbon", state: carbon },
  { name: "Gray 100", state: { ...carbon, theme: "g100" } },
  ...(Object.keys(looks) as LookKey[]).map((look) => {
    const { name, options, dark, ...start }: Look = looks[look];
    const heading = start.heading ?? start.font ?? carbon.heading;
    return {
      name,
      state: { ...carbon, ...start, heading, look, shape: shapeOf(look) },
    };
  }),
];

/** The options for `createTheme`, without the ones that change nothing. */
export function themeOptions(state: BuilderState): CreateThemeOptions {
  const { theme, brand, neutral, mark, font, heading, shape, overrides } =
    state;
  const look = lookOptions(state.look, theme);
  const words = shapes.flatMap(({ key, words: [usual], values }) => {
    const word = shape[key];
    if (word === usual) return [];
    return [[key, word === "look" ? look[key] : (values?.[word] ?? word)]];
  });
  const tokens = { ...look.tokens, ...overrides };
  const sans = fonts[font].family;
  const ownHeading = heading === font ? undefined : fonts[heading];
  return {
    theme,
    brand: brand.trim(),
    ...(neutral.trim() && { neutral: neutral.trim() }),
    ...(mark.trim() && { mark: mark.trim() }),
    ...Object.fromEntries(words),
    ...(look.gap !== undefined && { gap: look.gap }),
    ...((sans || ownHeading || look.font) && {
      font: {
        ...look.font,
        ...(sans && { sans }),
        ...(ownHeading && {
          heading: ownHeading.family ?? "'IBM Plex Sans', sans-serif",
        }),
      },
    }),
    ...(Object.keys(tokens).length > 0 && { tokens }),
  };
}

const baseTokens: Record<string, Record<CarbonTheme, string>> = {
  ...colorTokens,
  ...componentTokens,
};

/** A token the builder can override, with the CSS property that checks it. */
export type EditableRow = {
  name: string;
  property: string;
  base: Record<CarbonTheme, string> | string;
};

type EditableGroup = { id: string; label: string; rows: EditableRow[] };

/**
 * Every token that components read: all colors, then the type and spacing
 * tokens. Fluid type and the layout, container and size scales are left
 * out, because no component CSS reads them.
 */
export const editableGroups: EditableGroup[] = [
  ...[...colorGroups, ...componentGroups].map((group) => ({
    id: group.id,
    label: group.label,
    rows: group.rows.map((row) => ({
      name: row.name,
      property: "color",
      base: row.values,
    })),
  })),
  ...typeGroups
    .filter((group) => group.id !== "type-fluid")
    .map((group) => ({
      id: group.id,
      label: `${group.label} type`,
      rows: group.rows.flatMap((row) =>
        Object.entries(row.style).map(([property, value]) => ({
          name: `${row.name}-${property}`,
          property,
          base: value,
        })),
      ),
    })),
  {
    id: "spacing",
    label: "Spacing",
    rows: scaleGroups[0].rows
      .filter((row) => row.name.startsWith("spacing-"))
      .map((row) => ({ name: row.name, property: "padding", base: row.value })),
  },
];

const editableNames = new Set(
  editableGroups.flatMap((group) => group.rows.map((row) => row.name)),
);

const colorNames = new Set(
  editableGroups.flatMap((group) =>
    group.rows.filter((row) => row.property === "color").map((row) => row.name),
  ),
);

const BARE_KEY = /^[a-z]\w*$/i;

type Theme = ReturnType<typeof createTheme>;

export function tokenValue({ theme, tokens }: Theme, token: string) {
  return (
    (tokens as Tokens)[token] ?? baseTokens[token]?.[theme] ?? "transparent"
  );
}

const FAULT_NAMES: Record<string, string> = {
  "button-primary-text": "Main button",
  "text-on-color": "Main button",
  "link-primary": "Links",
  "text-primary": "Text",
  "text-secondary": "Second text",
  "text-helper": "Help text",
  "text-placeholder": "Placeholders",
  "text-error": "Errors",
  "border-strong": "Edges of fields",
  "--ccs-field-edge-color": "Edges of fields",
  "--ccs-mark-edge": "Edges of choices",
  field: "Fields",
  interactive: "Chosen things",
  focus: "Focus ring",
  "--ccs-header-text": "Header",
};

export type Fault = {
  name: string;
  /** Such as `1.4, needs 4.5`. */
  measure: string;
  color?: string;
  background?: string;
};

const SIZE_NAMES: Record<string, string> = {
  "size-xsmall": "Smallest controls",
  "size-small": "Small controls",
};

const isOnPage = (warning: ThemeWarning) =>
  warning.background === "--ccs-page-fill";

/** One line for each color that is hard to see, at its lowest contrast. */
export function themeFaults(result: Theme): Fault[] {
  const worst = new Map<string, ThemeWarning>();
  for (const warning of result.warnings) {
    // A gradient behind the page can fail where no text stands, so all of it
    // has one line of its own.
    const key = isOnPage(warning)
      ? "page"
      : (warning.foreground ?? warning.size);
    const known = worst.get(key);
    if (!known || (warning.ratio ?? 0) < (known.ratio ?? 0)) {
      worst.set(key, warning);
    }
  }
  return [...worst.values()].map((warning) =>
    warning.foreground
      ? {
          name: isOnPage(warning)
            ? "Text on the page"
            : (FAULT_NAMES[warning.foreground] ?? warning.foreground),
          measure: `${warning.ratio.toFixed(1)}, needs ${warning.minimum}`,
          color: tokenValue(result, warning.foreground),
          background: tokenValue(result, warning.background),
        }
      : {
          name: SIZE_NAMES[warning.size] ?? warning.size,
          measure: `${warning.height}px, needs ${warning.minimum}px`,
        },
  );
}

function objectLines(value: object, indent = "  "): string[] {
  return Object.entries(value).map(([key, item]) => {
    const name = BARE_KEY.test(key) ? key : JSON.stringify(key);
    if (typeof item !== "object" || Array.isArray(item)) {
      return `${indent}${name}: ${JSON.stringify(item)},`;
    }
    return [
      `${indent}${name}: {`,
      ...objectLines(item, `${indent}  `),
      `${indent}},`,
    ].join("\n");
  });
}

export function themeSnippet({ theme, tokens }: Theme) {
  return [
    "<script>",
    '  import { Theme } from "carbon-components-svelte";',
    `</${"script"}>`,
    "",
    "<Theme",
    `  theme="${theme}"`,
    "  tokens={{",
    ...objectLines(tokens, "    "),
    "  }}",
    "/>",
  ].join("\n");
}

export function createThemeSnippet(options: CreateThemeOptions) {
  return [
    'import { createTheme } from "carbon-components-svelte";',
    "",
    "const { tokens, warnings } = createTheme({",
    ...objectLines(options),
    "});",
    "",
    `// <Theme theme="${options.theme}" {tokens} />`,
  ].join("\n");
}

/** Names of the fonts that an app has to load itself. */
export const ownFonts = ({ font, heading }: BuilderState) =>
  [...new Set([font, heading])]
    .filter((key) => "files" in fonts[key])
    .map((key) => fonts[key].text);

const stripHash = (value: string) =>
  value.trim().replace(/^#(?=[0-9a-f]+$)/i, "");
const addHash = (value: string) =>
  /^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value.trim())
    ? `#${value.trim()}`
    : value.trim();

/**
 * Writes `theme=g10&brand=501214&corners=round&tokens=layer-01:f5f1ee`. Hex
 * values drop their `#`, and `:`, `;` and `,` stay unescaped, so the link
 * stays readable. What Carbon has too stays out.
 */
export function serializeBuilderState(state: BuilderState) {
  const params: [string, string][] = [
    ["theme", state.theme],
    ["brand", stripHash(state.brand)],
  ];
  for (const key of ["neutral", "mark"] as const) {
    if (state[key].trim()) params.push([key, stripHash(state[key])]);
  }
  for (const key of ["font", "heading"] as const) {
    if (state[key] !== carbon[key]) params.push([key, state[key]]);
  }
  if (state.look) params.push(["look", state.look]);
  const start = shapeOf(state.look);
  for (const { key } of shapes) {
    if (state.shape[key] !== start[key]) params.push([key, state.shape[key]]);
  }
  const tokens = Object.entries(state.overrides)
    .map(([token, value]) => `${token}:${stripHash(value ?? "")}`)
    .join(";");
  if (tokens) params.push(["tokens", tokens]);
  return params
    .map(
      ([key, value]) =>
        `${key}=${encodeURIComponent(value).replace(/%(3A|3B|2C)/gi, (code) => decodeURIComponent(code))}`,
    )
    .join("&");
}

/** Reads what `serializeBuilderState` wrote. Unknown values drop. */
export function parseBuilderState(
  params: URLSearchParams,
  themes: readonly CarbonTheme[],
): Partial<BuilderState> {
  const state: Partial<BuilderState> = {};
  const theme = params.get("theme") as CarbonTheme | null;
  if (theme && themes.includes(theme)) state.theme = theme;
  for (const key of ["brand", "neutral", "mark"] as const) {
    const color = params.get(key);
    if (color) state[key] = addHash(color.replace(/^#/, ""));
  }
  for (const key of ["font", "heading"] as const) {
    const font = params.get(key);
    if (font && Object.hasOwn(fonts, font)) state[key] = font as FontKey;
  }
  const look = params.get("look") ?? "";
  state.look = Object.hasOwn(looks, look) ? (look as LookKey) : "";
  state.shape = shapeOf(state.look);
  for (const { key, words } of shapes) {
    const word = params.get(key);
    if (word && words.includes(word)) {
      state.shape[key] = word;
    }
  }
  const overrides: Tokens = {};
  for (const pair of params.get("tokens")?.split(";") ?? []) {
    const [name, ...rest] = pair.split(":");
    const token = name.trim();
    const value = rest.join(":").trim();
    if (rest.length === 0 || !editableNames.has(token)) continue;
    // A font weight of 600 is no color.
    overrides[token] = colorNames.has(token) ? addHash(value) : value;
  }
  state.overrides = overrides;
  return state;
}
