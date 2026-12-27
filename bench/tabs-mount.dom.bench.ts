import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import TabsBench from "./fixtures/TabsBench.svelte";

group("mount Tabs", () => {
  for (const size of range(10, 100)) {
    task(`${size} tabs`, () => {
      render(TabsBench, { props: { count: size } });
      cleanup();
    });
  }
});
