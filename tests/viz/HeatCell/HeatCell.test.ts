import { render } from "@testing-library/svelte";
import HeatCell from "carbon-components-svelte/viz/HeatCell/HeatCell.svelte";
import type { ComponentProps } from "svelte";

type Props = ComponentProps<HeatCell>;

function read(props: Props) {
  const { container, unmount } = render(HeatCell, { props });
  const cell = container.querySelector<HTMLElement>(".bx--heat-cell");
  const result = {
    step: Number(cell?.dataset.step ?? 0),
    text: cell?.textContent?.trim(),
  };
  unmount();
  return result;
}

describe("HeatCell", () => {
  it("puts a value on an edge in the higher step", () => {
    const edges = [50, 65, 80, 90];
    const steps = [0, 49.9, 50, 65, 80, 89, 90, 120].map(
      (value) => read({ value, edges }).step,
    );
    expect(steps).toEqual([1, 1, 2, 3, 4, 4, 5, 5]);
  });

  it("counts the edges of a change away from zero and shows the sign", () => {
    const cells = [-6, -1, -0.5, 0, 0.5, 1, 6].map((value) =>
      read({ value, edges: [1, 6], scale: "change" }),
    );
    expect(cells).toEqual([
      { step: 1, text: "−6" },
      { step: 2, text: "−1" },
      { step: 0, text: "−0.5" },
      { step: 0, text: "0" },
      { step: 0, text: "+0.5" },
      { step: 4, text: "+1" },
      { step: 5, text: "+6" },
    ]);
  });

  it("marks only the values at or over a warning's edge", () => {
    const cells = [89, 90].map((value) =>
      read({ value, edges: [90], scale: "warning" }),
    );
    expect(cells).toEqual([
      { step: 0, text: "89" },
      { step: 1, text: "Warning 90" },
    ]);
  });

  it.each([null, undefined, Number.NaN])(
    "shows %s as a dash without a fill, even under a low edge",
    (value) => {
      expect(read({ value, edges: [0, 1, 2, 3] })).toEqual({
        step: 0,
        text: "– No data",
      });
    },
  );
});
