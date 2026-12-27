import type { ShareSegment } from "./shares.js";
import type { VizColor, VizPalette } from "./tokens.js";

export type SharePart<Id extends string | number = string> = {
  segment: ShareSegment<Id>;
  id: Id;
  label: string;
  /** The value or the share, as written next to the label. */
  text: string;
  color: string | undefined;
};

export type SharePartsOptions = {
  palette: VizPalette;
  valueType: "value" | "percent";
  formatValue: (value: number) => string;
  locale: string | undefined;
  /** Colors that the page gives to names. */
  pinned: Record<string, VizColor>;
  /** The ids that keep a color. The rest turn gray. */
  highlight?: ReadonlyArray<string | number>;
};

/**
 * What a chart of shares draws and writes for each segment: its name, its
 * value or share as text, and its color. The folded segment is neutral.
 */
export function shareParts<Id extends string | number = string>(
  segments: ReadonlyArray<ShareSegment<Id>>,
  options: SharePartsOptions,
): SharePart<Id>[];
