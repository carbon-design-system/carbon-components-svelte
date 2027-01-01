export type GeoGeometry =
  | {
      type: "Polygon";
      coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>;
    }
  | {
      type: "MultiPolygon";
      coordinates: ReadonlyArray<
        ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>
      >;
    }
  // An imported JSON file has a `string` here.
  | { type: string; coordinates?: unknown };

/** A GeoJSON feature. Only polygons are drawn. */
export type GeoFeature = {
  type?: string;
  id?: string | number;
  properties?: Record<string, unknown> | null;
  geometry: GeoGeometry | null;
};

export type GeoInput =
  | ReadonlyArray<GeoFeature>
  | { type?: string; features: ReadonlyArray<GeoFeature> };

export type GeoProjection = "mercator" | "equirectangular" | "equal-earth";

/** Features on a plane, in no unit, with y growing downward. */
export type GeoPlane = {
  shapes: ReadonlyArray<{
    id: string;
    feature: GeoFeature;
    rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  }>;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
};

export type GeoShape = {
  /** An SVG path. Fill it with `evenodd`, which cuts out its holes. */
  path: string;
  /** The middle of its largest part, and how far that reaches up and down. */
  x: number;
  top: number;
  bottom: number;
};

/**
 * The features that have an area, projected. Those with the same id are one
 * shape.
 */
export function projectFeatures(
  input: GeoInput,
  options: {
    idOf: (feature: GeoFeature) => unknown;
    projection?: GeoProjection;
  },
): GeoPlane;

/**
 * A position on the plane of the features, `NaN` for one that isn't two
 * numbers.
 */
export function projectPosition(
  position: unknown,
  projection: GeoProjection,
): [number, number];

/**
 * Draws a plane as large as `width` and `height` allow, in the middle of the
 * width. The height returned is that of the map.
 */
export function fitPlane(
  plane: GeoPlane,
  room: {
    width: number;
    height: number;
    padding?: number;
    /** What is drawn on the plane with a size in pixels. It stays inside. */
    circles?: ReadonlyArray<{ x: number; y: number; r: number }>;
  },
): {
  height: number;
  shapes: GeoShape[];
  /** Where a place of the plane is in the drawing. */
  placeOf: (x: number, y: number) => { x: number; y: number };
};
