import {
  buildGroups,
  buildScales,
  resolveDomain,
} from "../../../src/viz/Chart/model.js";

/** Scales with a slot per name and a y axis from 0 to `high`. */
export function slotScales(
  names: ReadonlyArray<string>,
  high: number,
  orientation: "vertical" | "horizontal" = "vertical",
) {
  const built = buildGroups(names, {
    x: (name) => name,
    y: () => 0,
    series: () => "value",
  });
  return buildScales(
    resolveDomain(built, { include: [0, high], zero: false }),
    { width: 300, height: 200 },
    { orientation },
  );
}
