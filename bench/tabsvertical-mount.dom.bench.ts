import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import TabsVerticalBench from "./fixtures/TabsVerticalBench.svelte";

group("mount TabsVertical", () => {
  for (const size of range(10, 100)) {
    task(`${size} tabs`, () => {
      render(TabsVerticalBench, { props: { count: size } });
      cleanup();
    });
  }
});
