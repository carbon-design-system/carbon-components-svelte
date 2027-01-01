import type { GeoFeature, GeoPlane, GeoProjection } from "./geo-path.js";
import type { Place, PlaceItem } from "./places.js";
import type { VizColor } from "./tokens.js";

/** A point on a map. */
export type MapPoint = {
  /** Defaults to `label`. */
  id?: string | number;
  label: string;
  /** Longitude and latitude, in the order of GeoJSON. */
  at: ReadonlyArray<number>;
  /** The area of its circle follows it. */
  value?: number | null;
  color?: VizColor;
};

/** A point with its place on the plane of the map. */
export type MapMark = Place & {
  /** Where it is in the list. */
  key: number;
  point: MapPoint;
  x: number;
  y: number;
  r: number;
  /** Whether it is drawn. */
  isOnMap: boolean;
};

/** A region or a point of a map. */
export type MapItem<T = any> = PlaceItem<T> &
  ({ feature: GeoFeature; point: null } | { feature: null; point: MapPoint });

/**
 * The points by name, each with its place on the plane and its radius. One
 * outside the map has no place.
 */
export function placePoints(
  points: ReadonlyArray<MapPoint>,
  plane: GeoPlane,
  options: {
    projection: GeoProjection;
    /** The smallest and the largest radius, in pixels. */
    sizeRange: readonly [number, number];
    locale?: string;
  },
): MapMark[];

/**
 * The smallest and the largest radius on a map of this width. Large circles
 * would cover the regions of a narrow one.
 */
export function fitSizes(
  sizeRange: readonly [number, number],
  width: number,
): [number, number];

/** The lowest and the highest value on the map, or `null` without one. */
export function pointRange(
  marks: ReadonlyArray<Pick<MapMark, "value" | "isOnMap">>,
): [number, number] | null;

/** How far from its center a circle is drawn, with its line. */
export function roomOf(mark: { r: number }): number;

/** How far from its center a circle can be pressed. */
export function reachOf(mark: { r: number }): number;

/**
 * The circle at a place in the drawing, or -1. Where several can be pressed,
 * the closest center wins.
 */
export function markAt(
  marks: ReadonlyArray<{ x: number; y: number; r: number }>,
  x: number,
  y: number,
): number;
