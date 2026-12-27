import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import OverflowMenuBench from "./fixtures/OverflowMenuBench.svelte";

group("mount open OverflowMenu", () => {
  for (const size of range(10, 100)) {
    task(`${size} items`, () => {
      render(OverflowMenuBench, { props: { count: size } });
      cleanup();
    });
  }
});
