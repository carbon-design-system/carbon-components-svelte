import { cleanup, render } from "@testing-library/svelte";
import { group, range, task } from "ostia";
import { tick } from "svelte";
import ContentSwitcherBench from "./fixtures/ContentSwitcherBench.svelte";

// Timed through tick(), so it includes the flush that registers the switches.
group("mount ContentSwitcher", () => {
  for (const size of range(10, 1000)) {
    task(`${size} switches`, async () => {
      render(ContentSwitcherBench, { props: { count: size } });
      await tick();
      cleanup();
    });
  }
});
