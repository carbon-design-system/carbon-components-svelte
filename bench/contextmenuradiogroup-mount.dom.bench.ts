import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import ContextMenuRadioGroupBench from "./fixtures/ContextMenuRadioGroupBench.svelte";

group("mount ContextMenuRadioGroup", () => {
  for (const size of range(10, 1000)) {
    task(`${size} options`, () => {
      render(ContextMenuRadioGroupBench, { props: { count: size } });
      cleanup();
    });
  }
});
