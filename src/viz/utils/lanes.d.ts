import type { IconComponent } from "../../utils/icon-component.js";

export type ActivityLane = {
  id: string;
  /** The person or agent. */
  name: string;
  /** The color of the avatar and the rings. Picked from `name` by default. */
  color?:
    | "red"
    | "magenta"
    | "purple"
    | "blue"
    | "cyan"
    | "teal"
    | "green"
    | "gray"
    | "cool-gray"
    | "warm-gray";
  /** Without a `color`, the icon stands in place of the avatar. */
  icon?: IconComponent;
  /** The source of a photo. */
  image?: string;
  initials?: string;
};

export type ActivityState = "done" | "proposed" | "removed" | "open";

export type ActivityEvent = {
  id: string;
  /** The `id` of the lane. */
  lane: string;
  start: Date | number;
  /** Without it, the bar is as wide as its text. */
  end?: Date | number;
  text: string;
  /** What screen readers read in place of `text`, such as a full sentence. */
  label?: string;
  /** `"open"` lasts until now. @default "done" */
  state?: ActivityState;
  /** `true` puts a ring in the color of the lane around the bar. */
  marked?: boolean;
  /** The `id` of the event that caused this one. */
  because?: string;
};

/** A moment that isn't an event, such as a release. */
export type ActivityMarker = {
  x: Date | number;
  /** Without it, screen readers don't read the marker. */
  label?: string;
  kind?: "error" | "warning" | "success" | "info";
};

export type LaneBar<T extends ActivityEvent = ActivityEvent> = {
  event: T;
  /** From the start of the axis, in pixels. */
  x: number;
  width: number;
  /** From the top of the first lane, in pixels. */
  y: number;
  /** `true` for what came after the selected event. */
  later: boolean;
};

/** A line from the cause to its effect. */
export type LaneLink = {
  /** The `id` of the effect. */
  id: string;
  d: string;
};

export type LaneLayout<T extends ActivityEvent = ActivityEvent> = {
  domain: [number, number];
  height: number;
  lanes: {
    lane: ActivityLane;
    height: number;
    bars: LaneBar<T>[];
    y: number;
  }[];
  links: LaneLink[];
  /** The position of a moment, in pixels. */
  map: (time: Date | number) => number;
};

export type LaneInput<T extends ActivityEvent = ActivityEvent> = {
  lanes: ReadonlyArray<ActivityLane>;
  events: ReadonlyArray<T>;
  now?: Date | number;
  domain?: readonly [Date | number, Date | number];
  selectedId?: string;
  /** The width of the axis, in pixels. */
  width: number;
  /** The measured width of each text, by event. Estimated when left out. */
  textWidths?: Readonly<Record<string, number>>;
  /** The ids of the events with a picture in place of the text. */
  pictureIds?: ReadonlyArray<string>;
};

/**
 * Place each event in its lane. Bars that would touch go to another line of
 * the lane, and the lane grows. Without a `domain`, the axis ends late enough
 * for the last bars to fit.
 */
export function getLaneLayout<T extends ActivityEvent>(
  input: LaneInput<T>,
): LaneLayout<T>;
