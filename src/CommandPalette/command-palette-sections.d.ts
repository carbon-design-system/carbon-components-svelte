import type { AsyncState } from "../utils/async-source.js";
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteLoaded,
  CommandPaletteStep,
} from "./CommandPalette.svelte.js";

export type PaletteRow = {
  key: string;
  /** The group the row is in, or `null` for a recent item or a step's. */
  group: CommandPaletteGroup | null;
} & (
  | { type: "item"; item: CommandPaletteItem; indices: number[] }
  | { type: "all"; count: number }
  | { type: "error"; source: string }
);

export type PaletteSection = {
  key: string;
  label: string;
  rows: PaletteRow[];
  /** Whether gray rows keep the place of results on their way. */
  waiting: boolean;
};

export type PaletteLoads = Record<
  string,
  AsyncState<CommandPaletteLoaded> | undefined
>;

export type PaletteContent = {
  sections: PaletteSection[];
  /** Whether nothing fits, and the items only have a similar name. */
  similar: boolean;
};

export type PaletteOptions = {
  query: string;
  groups: ReadonlyArray<CommandPaletteGroup>;
  recent: ReadonlyArray<CommandPaletteItem>;
  recentText: string;
  step: CommandPaletteStep | null | undefined;
  loads: PaletteLoads;
};

/** The key of a step's answer in `loads`. */
export const STEP_SOURCE: string;

/** The key of a group's answer in `loads`. */
export function sourceKey(group: CommandPaletteGroup): string;

/** The group whose `prefix` starts `query`, and what is typed after it. */
export function readQuery(
  query: string,
  groups: ReadonlyArray<CommandPaletteGroup>,
): { only: CommandPaletteGroup | undefined; text: string };

/** What the palette lists, in reading order. */
export function buildSections(options: PaletteOptions): PaletteContent;
