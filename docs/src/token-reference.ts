import type {
  CarbonTheme,
  ColorToken,
  ComponentToken,
  TypeStyle,
  TypeToken,
} from "carbon-components-svelte/tokens";
import {
  colorTokens,
  componentTokens,
  containerTokens,
  layoutTokens,
  sizeTokens,
  spacingTokens,
  typeTokens,
} from "carbon-components-svelte/tokens";

const REM_RE = /^(-?[\d.]+)rem$/;
const WHITESPACE_RE = /\s+/g;
const VAR_RE = /^var\((.*)\)$/;
const CDS_PREFIX_RE = /^--cds-/;
const SASS_PREFIX_RE = /^\$/;

/**
 * A group matches a token whose name is `prefix` or starts with `prefix-`,
 * or that is listed in `names`.
 */
export interface TokenGroupDefinition {
  id: string;
  label: string;
  prefix?: string;
  names?: string[];
}

export interface ColorRow {
  name: string;
  values: Record<CarbonTheme, string>;
}

export interface TokenGroup<Row> {
  id: string;
  label: string;
  rows: Row[];
}

export interface TypeRow {
  name: TypeToken;
  style: TypeStyle;
}

export interface ScaleRow {
  name: string;
  value: string;
}

/** Color groups, in the order Carbon's color token tables use. */
export const COLOR_GROUPS: TokenGroupDefinition[] = [
  {
    id: "background",
    label: "Background",
    prefix: "background",
  },
  {
    id: "layer",
    label: "Layer",
    prefix: "layer",
  },
  {
    id: "field",
    label: "Field",
    prefix: "field",
  },
  {
    id: "border",
    label: "Border",
    prefix: "border",
  },
  {
    id: "text",
    label: "Text",
    prefix: "text",
  },
  {
    id: "link",
    label: "Link",
    prefix: "link",
  },
  {
    id: "icon",
    label: "Icon",
    prefix: "icon",
  },
  {
    id: "support",
    label: "Support",
    prefix: "support",
  },
  {
    id: "focus",
    label: "Focus",
    prefix: "focus",
  },
  {
    id: "miscellaneous",
    label: "Miscellaneous",
    names: ["interactive", "highlight", "overlay", "toggle-off", "shadow"],
  },
  {
    id: "skeleton",
    label: "Skeleton",
    prefix: "skeleton",
  },
  {
    id: "ai",
    label: "AI",
    prefix: "ai",
  },
  {
    id: "chat",
    label: "Chat",
    prefix: "chat",
  },
];

export const COMPONENT_GROUPS: TokenGroupDefinition[] = [
  {
    id: "button",
    label: "Button",
    prefix: "button",
  },
  {
    id: "tag",
    label: "Tag",
    prefix: "tag",
  },
  {
    id: "notification",
    label: "Notification",
    prefix: "notification",
  },
  {
    id: "content-switcher",
    label: "Content switcher",
    prefix: "content-switcher",
  },
  {
    id: "status",
    label: "Status",
    prefix: "status",
  },
];

export const TYPE_GROUPS: TokenGroupDefinition[] = [
  {
    id: "type-utility",
    label: "Utility",
    names: [
      "label-01",
      "label-02",
      "helper-text-01",
      "helper-text-02",
      "legal-01",
      "legal-02",
      "code-01",
      "code-02",
    ],
  },
  {
    id: "type-body",
    label: "Body",
    prefix: "body",
  },
  {
    id: "type-heading",
    label: "Heading",
    prefix: "heading",
  },
  {
    id: "type-fluid",
    label: "Fluid",
    prefix: "fluid",
  },
];

export function groupMatches(group: TokenGroupDefinition, name: string) {
  if (group.names?.includes(name)) return true;
  if (!group.prefix) return false;
  return name === group.prefix || name.startsWith(`${group.prefix}-`);
}

/** Returns the names no group matched, so a new token can't go missing. */
export function groupNames(
  groups: TokenGroupDefinition[],
  names: string[],
): { groups: Map<string, string[]>; ungrouped: string[] } {
  const result = new Map(groups.map((group) => [group.id, [] as string[]]));
  const ungrouped: string[] = [];
  for (const name of names) {
    const group = groups.find((candidate) => groupMatches(candidate, name));
    if (group) result.get(group.id)?.push(name);
    else ungrouped.push(name);
  }
  return { groups: result, ungrouped };
}

function buildGroups<Row>(
  definitions: TokenGroupDefinition[],
  names: string[],
  toRow: (name: string) => Row,
): TokenGroup<Row>[] {
  const { groups, ungrouped } = groupNames(definitions, names);
  const result = definitions.map((definition) => ({
    id: definition.id,
    label: definition.label,
    rows: (groups.get(definition.id) ?? []).map(toRow),
  }));
  if (ungrouped.length) {
    result.push({
      id: `${definitions[0].id}-other`,
      label: "Other",
      rows: ungrouped.map(toRow),
    });
  }
  return result;
}

export const colorGroups = buildGroups(
  COLOR_GROUPS,
  Object.keys(colorTokens),
  (name): ColorRow => ({ name, values: colorTokens[name as ColorToken] }),
);

export const componentGroups = buildGroups(
  COMPONENT_GROUPS,
  Object.keys(componentTokens),
  (name): ColorRow => ({
    name,
    values: componentTokens[name as ComponentToken],
  }),
);

export const typeGroups = buildGroups(
  TYPE_GROUPS,
  Object.keys(typeTokens),
  (name): TypeRow => ({
    name: name as TypeToken,
    style: typeTokens[name as TypeToken],
  }),
);

function scaleRows(tokens: Record<string, string>): ScaleRow[] {
  return Object.entries(tokens).map(([name, value]) => ({ name, value }));
}

export const scaleGroups: TokenGroup<ScaleRow>[] = [
  {
    id: "spacing",
    label: "Spacing",
    rows: scaleRows(spacingTokens),
  },
  {
    id: "layout",
    label: "Layout",
    rows: scaleRows(layoutTokens),
  },
  {
    id: "container",
    label: "Container",
    rows: scaleRows(containerTokens),
  },
  {
    id: "size",
    label: "Size",
    rows: scaleRows(sizeTokens),
  },
];

export function remToPx(value: string) {
  const match = REM_RE.exec(value);
  if (!match) return undefined;
  return `${Number.parseFloat(match[1]) * 16}px`;
}

function compact(value: string) {
  return value.toLowerCase().replace(WHITESPACE_RE, "");
}

/**
 * Normalizes a query so a pasted `var(--cds-layer-01)` or `$layer-01`
 * matches `layer-01`.
 */
export function normalizeQuery(query: string) {
  return compact(query)
    .replace(VAR_RE, "$1")
    .replace(CDS_PREFIX_RE, "")
    .replace(SASS_PREFIX_RE, "");
}

export function matchesToken(
  query: string,
  name: string,
  values: Iterable<string>,
) {
  if (name.includes(query)) return true;
  for (const value of values) {
    if (compact(value).includes(query)) return true;
  }
  return false;
}

export function filterGroups<Row extends { name: string }>(
  groups: TokenGroup<Row>[],
  query: string,
  valuesOf: (row: Row) => Iterable<string>,
): TokenGroup<Row>[] {
  if (!query) return groups;
  return groups
    .map((group) => ({
      ...group,
      rows: group.rows.filter((row) =>
        matchesToken(query, row.name, valuesOf(row)),
      ),
    }))
    .filter((group) => group.rows.length > 0);
}
