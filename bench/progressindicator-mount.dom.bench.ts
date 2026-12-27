import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import ProgressIndicatorBench from "./fixtures/ProgressIndicatorBench.svelte";

group("mount ProgressIndicator", () => {
  for (const size of range(10, 100)) {
    task(`${size} steps`, () => {
      render(ProgressIndicatorBench, { props: { count: size } });
      cleanup();
    });
  }
});
