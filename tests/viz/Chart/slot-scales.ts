import {
  buildGroups,
  buildScales,
  resolveDomain,
} from "../../../src/viz/Chart/model.js";

/** Scales with a slot per name and a y axis from 0 to `high`. */
export function slotScales(
  names: ReadonlyArray<string>,
  high: number,
  {
    orientation = "vertical",
    yScale = "linear",
  }: {
    orientation?: "vertical" | "horizontal";
    yScale?: "linear" | "log";
  } = {},
) {
  const built = buildGroups(names, {
    x: (name) => name,
    y: () => 0,
    series: () => "value",
  });
  return buildScales(
    resolveDomain(built, {
      include: [yScale === "log" ? 1 : 0, high],
      zero: false,
      yScale,
    }),
    { width: 300, height: 200 },
    { orientation },
  );
}
