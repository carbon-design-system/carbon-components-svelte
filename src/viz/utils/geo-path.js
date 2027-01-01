// @ts-check
// Project GeoJSON polygons and write them as SVG paths.

const RADIANS = Math.PI / 180;
/** Mercator stretches without bound toward the poles, so it stops short. */
const MAX_LATITUDE = 85.05113;
const SIN_60 = Math.sqrt(3) / 2;
/** Enough for the room around circles to settle within a pixel. */
const CIRCLE_PASSES = 4;

/**
 * Keeps areas true. The numbers are those of Šavrič, Patterson and Jenny,
 * "The Equal Earth map projection" (2018).
 *
 * @param {number} longitude
 * @param {number} latitude
 * @returns {[number, number]}
 */
function equalEarth(longitude, latitude) {
  const t = Math.asin(SIN_60 * Math.sin(latitude * RADIANS));
  const t2 = t * t;
  const t6 = t2 ** 3;
  const y = t * (1.340264 - 0.081106 * t2 + t6 * (0.000893 + 0.003796 * t2));
  const slope =
    1.340264 - 3 * 0.081106 * t2 + t6 * (7 * 0.000893 + 9 * 0.003796 * t2);
  return [(longitude * Math.cos(t)) / (SIN_60 * slope), -y / RADIANS];
}

/**
 * @param {ReadonlyArray<number>} position Longitude and latitude, in degrees.
 * @param {import("./geo-path.d.ts").GeoProjection} projection
 * @returns {[number, number]}
 */
function project([longitude, latitude], projection) {
  if (projection === "equirectangular") return [longitude, -latitude];
  if (projection === "equal-earth") return equalEarth(longitude, latitude);
  const clamped = Math.min(Math.max(latitude, -MAX_LATITUDE), MAX_LATITUDE);
  return [
    longitude,
    -Math.log(Math.tan(Math.PI / 4 + (clamped * RADIANS) / 2)) / RADIANS,
  ];
}

/**
 * A position on the plane of the features, `NaN` for one that isn't two
 * numbers.
 *
 * @param {unknown} position
 * @param {import("./geo-path.d.ts").GeoProjection} projection
 * @returns {[number, number]}
 */
export function projectPosition(position, projection) {
  const isPosition =
    Array.isArray(position) &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]);
  return isPosition ? project(position, projection) : [Number.NaN, Number.NaN];
}

/**
 * @param {import("./geo-path.d.ts").GeoFeature} feature
 * @returns {ReadonlyArray<ReadonlyArray<ReadonlyArray<number>>>}
 */
function ringsOf({ geometry }) {
  // `type` can be any string, so it doesn't narrow the coordinates.
  const coordinates = /** @type {any} */ (geometry)?.coordinates;
  if (geometry?.type === "Polygon") return coordinates;
  if (geometry?.type === "MultiPolygon") return coordinates.flat();
  return [];
}

/**
 * Twice the area of a ring.
 * @param {ReadonlyArray<readonly [number, number]>} ring
 */
function areaOf(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = ring[i];
    const [nextX, nextY] = ring[(i + 1) % ring.length];
    sum += x * nextY - nextX * y;
  }
  return Math.abs(sum);
}

/**
 * The features that have an area, projected. Those with the same id are one
 * shape.
 *
 * @param {import("./geo-path.d.ts").GeoInput} input
 * @param {{ idOf: (feature: import("./geo-path.d.ts").GeoFeature) => unknown; projection?: import("./geo-path.d.ts").GeoProjection }} options
 * @returns {import("./geo-path.d.ts").GeoPlane}
 */
export function projectFeatures(input, { idOf, projection = "mercator" }) {
  const features =
    "features" in input
      ? input.features
      : /** @type {ReadonlyArray<import("./geo-path.d.ts").GeoFeature>} */ (
          input
        );
  let x0 = Number.POSITIVE_INFINITY;
  let x1 = Number.NEGATIVE_INFINITY;
  let y0 = Number.POSITIVE_INFINITY;
  let y1 = Number.NEGATIVE_INFINITY;
  /** @type {Map<string, { id: string; feature: import("./geo-path.d.ts").GeoFeature; rings: Array<[number, number][]> }>} */
  const shapes = new Map();
  for (const feature of features) {
    const rings = ringsOf(feature)
      .map((ring) =>
        ring
          .map((position) => project(position, projection))
          .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y)),
      )
      .filter((ring) => ring.length > 2);
    for (const ring of rings) {
      for (const [x, y] of ring) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
    if (rings.length === 0) continue;
    const id = String(idOf(feature));
    const shape = shapes.get(id);
    if (shape) shape.rings.push(...rings);
    else shapes.set(id, { id, feature, rings });
  }
  // The largest part first, which is where its tooltip points.
  for (const { rings } of shapes.values()) {
    const areas = new Map(rings.map((ring) => [ring, areaOf(ring)]));
    rings.sort((a, b) => Number(areas.get(b)) - Number(areas.get(a)));
  }
  return { shapes: [...shapes.values()], x0, x1, y0, y1 };
}

/** @param {number} n */
const round = (n) => Math.round(n * 10) / 10;

/**
 * Draws a plane as large as `width` and `height` allow, in the middle of the
 * width.
 *
 * @param {import("./geo-path.d.ts").GeoPlane} plane
 * @param {{ width: number; height: number; padding?: number; circles?: ReadonlyArray<{ x: number; y: number; r: number }> }} room
 * @returns {{ height: number; shapes: import("./geo-path.d.ts").GeoShape[]; placeOf: (x: number, y: number) => { x: number; y: number } }}
 */
export function fitPlane({ shapes, x0, x1, y0, y1 }, room) {
  const { width, height, padding = 0, circles = [] } = room;
  if (shapes.length === 0)
    return { height, shapes: [], placeOf: () => ({ x: 0, y: 0 }) };
  let before = padding;
  let after = padding;
  let above = padding;
  let below = padding;
  let scale = 0;
  // A circle near the edge needs room past it, which makes the map smaller
  // and brings the circle closer to the edge.
  for (let pass = 0; pass < (circles.length > 0 ? CIRCLE_PASSES : 1); pass++) {
    scale = Math.min(
      Math.max(width - before - after, 1) / (x1 - x0 || 1),
      Math.max(height - above - below, 1) / (y1 - y0 || 1),
    );
    for (const { x, y, r } of circles) {
      before = Math.max(before, r - (x - x0) * scale);
      after = Math.max(after, r - (x1 - x) * scale);
      above = Math.max(above, r - (y - y0) * scale);
      below = Math.max(below, r - (y1 - y) * scale);
    }
  }
  const start = before + (width - before - after - (x1 - x0) * scale) / 2;
  /** @param {number} x @param {number} y */
  const placeOf = (x, y) => ({
    x: round(start + (x - x0) * scale),
    y: round(above + (y - y0) * scale),
  });
  return {
    height: Math.ceil((y1 - y0) * scale + above + below),
    placeOf,
    shapes: shapes.map(({ rings }) => {
      let left = Number.POSITIVE_INFINITY;
      let right = Number.NEGATIVE_INFINITY;
      let top = Number.POSITIVE_INFINITY;
      let bottom = Number.NEGATIVE_INFINITY;
      const path = rings
        .map((ring, index) => {
          let last = "";
          let drawn = "";
          for (const point of ring) {
            const x = round(start + (point[0] - x0) * scale);
            const y = round(above + (point[1] - y0) * scale);
            if (index === 0) {
              left = Math.min(left, x);
              right = Math.max(right, x);
              top = Math.min(top, y);
              bottom = Math.max(bottom, y);
            }
            // A detailed map has many points in the same place.
            const next = `${x},${y}`;
            if (next === last) continue;
            drawn += `${last ? "L" : "M"}${next}`;
            last = next;
          }
          return `${drawn}Z`;
        })
        .join("");
      return { path, x: round((left + right) / 2), top, bottom };
    }),
  };
}
