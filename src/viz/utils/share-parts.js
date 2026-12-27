// @ts-check
import { formatShare } from "./format-compact.js";
import { contextColors, pinnedColor } from "./page-colors.js";
import { categoricalColors, vizColor } from "./tokens.js";

/**
 * What a chart of shares draws and writes for each segment: its name, its
 * value or share as text, and its color. The folded segment is neutral.
 * @template {string | number} Id
 * @param {ReadonlyArray<import("./shares.d.ts").ShareSegment<Id>>} segments
 * @param {import("./share-parts.d.ts").SharePartsOptions} options
 * @returns {import("./share-parts.d.ts").SharePart<Id>[]}
 */
export function shareParts(
  segments,
  { palette, valueType, formatValue, locale, pinned, highlight },
) {
  const own = segments.filter((segment) => segment.items === null);
  const colors = categoricalColors(own.length, palette);
  const grays = contextColors(
    own.map((segment) => segment.item.id),
    highlight,
    Object.fromEntries(
      own
        .map(({ item }) => [item.id, item.color ?? pinned[item.label]])
        .filter(([, color]) => color !== undefined),
    ),
  );
  return segments.map((segment, i) => ({
    segment,
    id: segment.item.id,
    label: segment.item.label,
    text:
      valueType === "value"
        ? formatValue(segment.value)
        : formatShare(segment.share, segment.rounded, locale),
    color:
      segment.items === null
        ? (grays[String(segment.item.id)] ??
          vizColor(segment.item.color) ??
          pinnedColor(pinned, segment.item.label, colors[i]))
        : "var(--cds-viz-neutral)",
  }));
}
