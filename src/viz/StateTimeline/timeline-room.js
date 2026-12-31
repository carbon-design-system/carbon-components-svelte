// @ts-check
import { labelWidth as textWidth } from "../Chart/label-layout.js";

export const ROW_GAP = 4;
export const AXIS = 24;

const LABEL_GAP = 8;
/** Where the plot of a `Chart` ends too, so the times line up. */
export const END = 16;

/**
 * @param {ReadonlyArray<string>} names
 * @param {number} width Of the chart.
 * @param {number | undefined} labelWidth
 * @param {number} [reach] What a mark takes of the room for the names.
 * @returns {import("./timeline-room.d.ts").TimelineRoom}
 */
export function timelineRoom(names, width, labelWidth, reach = 0) {
  const side =
    labelWidth ??
    Math.min(
      width * 0.4,
      reach +
        Math.max(END, ...names.map((name) => LABEL_GAP + textWidth(name))),
    );
  return { side, plotWidth: Math.max(40, width - side - END) };
}
